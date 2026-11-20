import logging
import time
from typing import Dict, Tuple
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
from app.core.config import settings
from app.core.redis import consume_redis_rate_limit, get_redis_client
from app.services.property_photos import MAX_PROPERTY_PHOTO_BYTES

logger = logging.getLogger(__name__)

# Per-process sliding-window counters. These live in this process only: with N
# workers or replicas every client effectively gets N x the configured budget,
# and a restart forgets the window. That limitation is stated out loud rather
# than papered over - production logs it once, /health reports Redis as
# `not_configured`, and docs/DEPLOYMENT.md says a shared store is required before
# scaling out. Stale keys are swept so the dicts cannot grow without bound.
client_request_counts: Dict[str, Tuple[int, float]] = {}
auth_request_counts: Dict[str, Tuple[int, float]] = {}

_WINDOW_SECONDS = 60
# Sweep once the table is this large; the cost of a sweep is proportional to the
# number of tracked IPs and is amortised over thousands of requests.
_SWEEP_THRESHOLD = 4096
_production_note_logged = False

_AUTH_SENSITIVE_PATHS = (
    "/api/v1/auth/login",
    "/api/v1/auth/register",
    "/api/v1/auth/refresh",
    "/api/v1/auth/change-password",
    "/api/v1/auth/forgot-password",
    "/api/v1/auth/reset-password",
)
_MAX_PROPERTY_PHOTO_REQUEST_BYTES = MAX_PROPERTY_PHOTO_BYTES + 64 * 1024


def sweep_stale(store: Dict[str, Tuple[int, float]], now: float, window: float = _WINDOW_SECONDS) -> int:
    """Drop entries whose window has expired. Returns how many were removed."""
    stale = [key for key, (_, window_start) in store.items() if now - window_start > window]
    for key in stale:
        del store[key]
    return len(stale)


def consume(store: Dict[str, Tuple[int, float]], key: str, limit: int, now: float,
            window: float = _WINDOW_SECONDS) -> bool:
    """Count one request for ``key``. False means the budget is spent."""
    count, window_start = store.get(key, (0, now))
    if now - window_start > window:
        store[key] = (1, now)
        return True
    if count >= limit:
        return False
    store[key] = (count + 1, window_start)
    if len(store) > _SWEEP_THRESHOLD:
        sweep_stale(store, now, window)
    return True


def note_production_limitation() -> None:
    """Say once, in production, that the limiter is not shared between workers."""
    global _production_note_logged
    if _production_note_logged:
        return
    _production_note_logged = True
    if not getattr(settings, "REDIS_URL", None):
        logger.warning(
            "Rate limiting is per-process (in-memory): each worker and replica enforces "
            "its own budget. Set REDIS_URL to share rate limits across multi-replica deployments."
        )


class SecurityAndRateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if settings.ENVIRONMENT.lower() in ("production", "prod") and get_redis_client() is None:
            # Only true when the limiter really is per-process; a connected Redis
            # store shares the budget across workers and replicas.
            note_production_limitation()

        # 1. Basic IP-based rate limiting
        client_ip = request.client.host if request.client else "127.0.0.1"
        now = time.time()

        # Exclude docs and health from strict limit
        path = request.url.path
        if not (path.startswith("/docs") or path.startswith("/openapi.json") or path == "/api/v1/health"):
            allowed = await consume_redis_rate_limit(f"global:{client_ip}", settings.RATE_LIMIT_PER_MINUTE)
            if allowed is None:
                allowed = consume(client_request_counts, client_ip, settings.RATE_LIMIT_PER_MINUTE, now)
            if not allowed:
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded. Please wait a minute."},
                )

        # 1b. Stricter per-IP window for credential endpoints (brute-force /
        # credential-stuffing damping; account lockout covers targeted attacks).
        if path in _AUTH_SENSITIVE_PATHS:
            allowed_auth = await consume_redis_rate_limit(f"auth:{client_ip}", settings.AUTH_RATE_LIMIT_PER_MINUTE)
            if allowed_auth is None:
                allowed_auth = consume(auth_request_counts, client_ip, settings.AUTH_RATE_LIMIT_PER_MINUTE, now)
            if not allowed_auth:
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many authentication attempts. Please wait a minute."},
                )

        # Reject oversized photo bodies before FastAPI parses multipart data to disk.
        if (
            request.method == "POST"
            and path.startswith(f"{settings.API_V1_STR}/properties/")
            and path.endswith("/photos")
        ):
            declared_size = request.headers.get("content-length")
            if declared_size is None:
                return JSONResponse(status_code=411, content={"detail": "Photo uploads require a Content-Length header."})
            try:
                request_size = int(declared_size)
            except ValueError:
                return JSONResponse(status_code=400, content={"detail": "Invalid Content-Length header."})
            if request_size < 0:
                return JSONResponse(status_code=400, content={"detail": "Invalid Content-Length header."})
            if request_size > _MAX_PROPERTY_PHOTO_REQUEST_BYTES:
                return JSONResponse(status_code=413, content={"detail": "Photo upload request exceeds the maximum allowed size."})

        # 2. Process request & timing
        start_time = time.time()
        response: Response = await call_next(request)
        process_time = time.time() - start_time

        # 3. Security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), camera=(), microphone=()"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://unpkg.com https://cdn.jsdelivr.net; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com data:; "
            "img-src 'self' data: https: blob:; "
            "connect-src 'self' https: wss:; "
            "frame-ancestors 'none';"
        )
        if settings.ENVIRONMENT == "production":
            # Only meaningful behind TLS; instruct browsers to stay on HTTPS.
            response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains"
        response.headers["X-Process-Time"] = f"{process_time:.4f}s"
        
        return response
