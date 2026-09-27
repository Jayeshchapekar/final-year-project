"""
Centralized Rate Limiting Configuration & Middleware Infrastructure.
Uses SlowAPI backed by Redis (with seamless automatic in-memory fallback).
Provides RFC 6585 compliant 429 JSON responses with Retry-After and X-RateLimit headers.
"""
import time
import logging

from fastapi import Request, Response
from fastapi.responses import JSONResponse
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded

from app.core.config import settings

logger = logging.getLogger(__name__)


def get_real_client_ip(request: Request) -> str:
    """
    Extract authoritative client IP address.
    Checks X-Forwarded-For (first IP) and X-Real-IP before falling back to request.client.host.
    """
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        # Take the leftmost IP representing the initial client
        client_ip = forwarded.split(",")[0].strip()
        if client_ip:
            return client_ip

    real_ip = request.headers.get("X-Real-IP")
    if real_ip and real_ip.strip():
        return real_ip.strip()

    if request.client and request.client.host:
        return request.client.host

    return "127.0.0.1"


def get_storage_uri() -> str:
    """
    Test Redis availability with a fast socket timeout.
    Returns Redis URL if reachable, else falls back to memory:// storage.
    """
    redis_url = getattr(settings, "REDIS_URL", "redis://localhost:6379/0")
    if not redis_url or redis_url.startswith("memory://"):
        return "memory://"

    try:
        import redis
        client = redis.from_url(redis_url, socket_connect_timeout=0.4, socket_timeout=0.4)
        client.ping()
        logger.info(f"Rate limiting storage connected to Redis at {redis_url}")
        return redis_url
    except Exception as e:
        logger.info(f"Redis is unavailable ({e}). Using in-memory rate limiting storage.")
        return "memory://"


# Global Limiter Instance
limiter = Limiter(
    key_func=get_real_client_ip,
    storage_uri=get_storage_uri(),
    headers_enabled=False,  # Custom handler injects standard RFC 6585 headers cleanly
    strategy="fixed-window",
    enabled=getattr(settings, "RATE_LIMITING_ENABLED", True),
)


def get_chatbot_limit(key: str) -> str:
    """
    Dynamic rate limit key for AI Chatbot:
    - 60 requests/minute for authenticated users (key starts with 'user:')
    - 15 requests/minute for anonymous users (key starts with 'ip:')
    """
    if key and str(key).startswith("user:"):
        return settings.RATE_LIMIT_CHATBOT_AUTH

    return settings.RATE_LIMIT_CHATBOT_ANON


def get_user_or_ip_key(request: Request) -> str:
    """
    Key function that groups by authenticated user ID if logged in,
    or client IP if unauthenticated.
    """
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        try:
            from app.utils.auth import decode_token
            token = auth_header.split(" ")[1]
            payload = decode_token(token)
            user_id = payload.get("sub")
            if user_id and payload.get("type") == "access":
                return f"user:{user_id}"
        except Exception:
            pass

    return f"ip:{get_real_client_ip(request)}"


async def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded) -> Response:
    """
    Standardized RFC 6585 compliant 429 handler.
    Injects Retry-After and X-RateLimit-Limit headers.
    """
    view_limit = getattr(request.state, "view_rate_limit", None)
    retry_after = 60

    if view_limit and hasattr(limiter, "limiter"):
        try:
            window_stats = limiter.limiter.get_window_stats(view_limit[0], *view_limit[1])
            reset_in = 1 + window_stats[0]
            retry_after = max(1, int(reset_in - time.time()))
        except Exception:
            pass

    limit_desc = str(exc.detail) if hasattr(exc, "detail") else "Rate limit exceeded"

    headers = {
        "Retry-After": str(retry_after),
        "X-RateLimit-Limit": limit_desc,
    }

    return JSONResponse(
        status_code=429,
        content={
            "detail": f"Too many requests. Rate limit exceeded ({limit_desc}). Please try again later.",
            "error": "too_many_requests",
            "retry_after_seconds": retry_after,
        },
        headers=headers,
    )
