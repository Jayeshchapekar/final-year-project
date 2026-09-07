"""
AgriConnect — FastAPI Backend Entry Point
Run with: uvicorn main:app --reload
Docs at:  http://localhost:8000/docs
"""
import logging
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.core.database import engine, Base
from app.core.limiter import limiter, rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from app.api import auth, equipment, marketplace, payments, chat, weather, reviews, mandi, admin, crop_doctor, crop_calendar
from app.bookings import router as bookings
from app.chatbot import router as chatbot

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
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ── Rate Limiting (SlowAPI with Redis / In-Memory Fallback) ───────────────────
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

# ── CORS (allow React frontend to call this API) ──────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=r".*" if settings.DEBUG else None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
app.include_router(payments.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")
app.include_router(weather.router, prefix="/api/v1")
app.include_router(reviews.router, prefix="/api/v1")
app.include_router(mandi.router)
app.include_router(admin.router, prefix="/api/v1")
app.include_router(crop_doctor.router, prefix="/api/v1")
app.include_router(crop_calendar.router, prefix="/api/v1")
app.include_router(chatbot, prefix="/api/v1")
# app.include_router(crops.router, prefix="/api/v1")

# ── health check ──────────────────────────────────────────────────────────────

@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "app": settings.APP_NAME, "version": "1.0.0"}

@app.get("/health", tags=["Health"])
@app.get("/api/v1/health", tags=["Health"])
def health():
    return {"status": "healthy"}
