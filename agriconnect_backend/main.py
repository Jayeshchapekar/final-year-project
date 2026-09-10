"""
AgriConnect — FastAPI Backend Entry Point
Run with: uvicorn main:app --reload
Docs at:  http://localhost:8000/docs
"""
import logging
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from starlette.responses import RedirectResponse
from uvicorn.middleware.proxy_headers import ProxyHeadersMiddleware
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.core.database import engine, Base
from app.core.limiter import limiter, rate_limit_exceeded_handler
from app.core.logging_filter import install_sensitive_data_filter
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from app.api import auth, equipment, marketplace, payments, chat, weather, reviews, mandi, admin, crop_doctor, crop_calendar
from app.bookings import router as bookings
from app.chatbot import router as chatbot

# Install centralized log filter to scrub credentials and secrets
install_sensitive_data_filter()
logger = logging.getLogger(__name__)


# ── lifespan (startup / shutdown) ─────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create all tables if they don't exist
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created / verified.")
    yield
    # Shutdown: cleanup if needed
    logger.info("Application shutting down.")


app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API for AgriConnect — Digital Agriculture Platform",
    version="1.0.0",
    docs_url="/docs" if settings.enable_docs else None,
    redoc_url="/redoc" if settings.enable_docs else None,
    openapi_url="/openapi.json" if settings.enable_docs else None,
    lifespan=lifespan,
)



# ── Rate Limiting (SlowAPI with Redis / In-Memory Fallback) ───────────────────
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

# ── Proxy Headers (Trust X-Forwarded-Proto / X-Forwarded-For from Reverse Proxy) ─
app.add_middleware(ProxyHeadersMiddleware, trusted_hosts=["*"])

# ── CORS (allow React frontend to call this API) ──────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=r".*" if settings.DEBUG else None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── HTTPS Redirection Middleware (Deployment / Proxy Aware) ───────────────────
@app.middleware("http")
async def handle_https_redirect(request: Request, call_next):
    # Only enforce if explicitly configured and non-debug to prevent proxy loops
    forwarded_proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    if not settings.DEBUG and getattr(settings, "FORCE_HTTPS", False) and forwarded_proto == "http":
        url = request.url.replace(scheme="https")
        return RedirectResponse(url=str(url), status_code=301)
    return await call_next(request)

# ── Security Headers Middleware (OWASP Standard) ──────────────────────────────
@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(self)"
    return response


# ── global error handlers ─────────────────────────────────────────────────────

SENSITIVE_VALIDATION_FIELDS = {
    "password", "current_password", "new_password", 
    "otp", "secret", "credential", "token", "authorization"
}

@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    clean_errors = []
    for error in exc.errors():
        err = dict(error)
        loc = [str(x).lower() for x in err.get("loc", [])]
        if any(field in loc for field in SENSITIVE_VALIDATION_FIELDS):
            err["input"] = "[REDACTED]"
        elif isinstance(err.get("input"), dict):
            sanitized_input = dict(err["input"])
            for k in list(sanitized_input.keys()):
                if any(sf in str(k).lower() for sf in SENSITIVE_VALIDATION_FIELDS):
                    sanitized_input[k] = "[REDACTED]"
            err["input"] = sanitized_input
        clean_errors.append(err)

    return JSONResponse(
        status_code=422,
        content={"detail": jsonable_encoder(clean_errors)}
    )

@app.exception_handler(SQLAlchemyError)
async def db_error_handler(request: Request, exc: SQLAlchemyError):
    error_ref = uuid.uuid4().hex[:8]
    logger.error(f"Database error [Ref: {error_ref}]: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Database error. Please try again.", "error_reference": error_ref}
    )

@app.exception_handler(Exception)
async def general_error_handler(request: Request, exc: Exception):
    error_ref = uuid.uuid4().hex[:8]
    logger.error(f"Unhandled error [Ref: {error_ref}]: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected error occurred. Please try again.", "error_reference": error_ref}
    )

# ── routers ───────────────────────────────────────────────────────────────────

app.include_router(auth.router, prefix="/api/v1")
app.include_router(equipment.router)
app.include_router(marketplace.router, prefix="/api/v1")
app.include_router(bookings.router)
app.include_router(bookings.router, prefix="/api/v1/equipment")
app.include_router(payments.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")
app.include_router(weather.router, prefix="/api/v1")
app.include_router(reviews.router, prefix="/api/v1")
app.include_router(mandi.router)
app.include_router(admin.router, prefix="/api/v1")
app.include_router(crop_doctor.router, prefix="/api/v1")
app.include_router(crop_calendar.router, prefix="/api/v1")
app.include_router(chatbot, prefix="/api/v1")

# ── health check ──────────────────────────────────────────────────────────────

@app.get("/", tags=["Health"])
def root():
    return {"status": "ok"}

@app.get("/health", tags=["Health"])
@app.get("/api/v1/health", tags=["Health"])
def health():
    return {"status": "healthy"}

