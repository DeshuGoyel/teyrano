import time
from typing import Dict, Tuple
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
from app.core.config import settings

# In-memory sliding window rate limiter (backed by Redis in production)
client_request_counts: Dict[str, Tuple[int, float]] = {}
auth_request_counts: Dict[str, Tuple[int, float]] = {}

_AUTH_SENSITIVE_PATHS = (
    "/api/v1/auth/login",
    "/api/v1/auth/register",
    "/api/v1/auth/refresh",
    "/api/v1/auth/change-password",
)


class SecurityAndRateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # 1. Basic IP-based rate limiting
        client_ip = request.client.host if request.client else "127.0.0.1"
        now = time.time()
        
        # Exclude docs and health from strict limit
        path = request.url.path
        if not (path.startswith("/docs") or path.startswith("/openapi.json") or path == "/api/v1/health"):
            count, window_start = client_request_counts.get(client_ip, (0, now))
            if now - window_start > 60:
                # Reset window
                client_request_counts[client_ip] = (1, now)
            else:
                if count >= settings.RATE_LIMIT_PER_MINUTE:
                    return JSONResponse(
                        status_code=429,
                        content={"detail": "Rate limit exceeded. Please wait a minute."},
                    )
                client_request_counts[client_ip] = (count + 1, window_start)

        # 1b. Stricter per-IP window for credential endpoints (brute-force /
        # credential-stuffing damping; account lockout covers targeted attacks).
        if path in _AUTH_SENSITIVE_PATHS:
            a_count, a_start = auth_request_counts.get(client_ip, (0, now))
            if now - a_start > 60:
                auth_request_counts[client_ip] = (1, now)
            else:
                if a_count >= settings.AUTH_RATE_LIMIT_PER_MINUTE:
                    return JSONResponse(
                        status_code=429,
                        content={"detail": "Too many authentication attempts. Please wait a minute."},
                    )
                auth_request_counts[client_ip] = (a_count + 1, a_start)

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
        if settings.ENVIRONMENT == "production":
            # Only meaningful behind TLS; instruct browsers to stay on HTTPS.
            response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains"
        response.headers["X-Process-Time"] = f"{process_time:.4f}s"
        
        return response
