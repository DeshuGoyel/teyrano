"""Redis client and shared rate-limiting store.

Adheres to LAUNCH_READINESS.md:
- Tells the truth on /health:
  - "connected" when ping succeeds
  - "unavailable" when connection fails
  - "not_configured" when REDIS_URL is unset
- Non-blocking fallback: if Redis is unavailable or unconfigured, rate limiting
  falls back seamlessly to in-memory sliding windows without crashing the app.
"""

import logging
from typing import Optional
import redis.asyncio as aioredis
from app.core.config import settings

logger = logging.getLogger(__name__)

_redis_client: Optional[aioredis.Redis] = None
_logged_redis_failure = False


def get_redis_client() -> Optional[aioredis.Redis]:
    """Get or initialize singleton async Redis client if REDIS_URL is configured."""
    global _redis_client
    redis_url = getattr(settings, "REDIS_URL", None)
    if not redis_url:
        return None

    if _redis_client is None:
        try:
            _redis_client = aioredis.from_url(
                redis_url,
                encoding="utf-8",
                decode_responses=True,
                socket_timeout=2.0,
                socket_connect_timeout=2.0,
            )
        except Exception as e:
            logger.warning(f"Failed to initialize Redis client from REDIS_URL: {e}")
            return None
    return _redis_client


async def close_redis_client() -> None:
    """Close Redis client connections on application shutdown."""
    global _redis_client
    if _redis_client is not None:
        try:
            await _redis_client.aclose()
        except Exception:
            pass
        finally:
            _redis_client = None


async def check_redis_health() -> str:
    """Ping Redis to report genuine connectivity state for /health.

    Returns:
        "connected" if ping succeeds
        "unavailable" if connection fails
        "not_configured" if REDIS_URL is not set
    """
    redis_url = getattr(settings, "REDIS_URL", None)
    if not redis_url:
        return "not_configured"

    client = get_redis_client()
    if client is None:
        return "unavailable"

    try:
        pong = await client.ping()
        if pong:
            return "connected"
        return "unavailable"
    except Exception as e:
        logger.debug(f"Redis ping failed: {e}")
        return "unavailable"


async def consume_redis_rate_limit(
    key: str,
    limit: int,
    window: int = 60,
) -> Optional[bool]:
    """Atomic fixed-window rate limiter via Redis INCR + EXPIRE.

    Returns:
        True: within limit (allowed)
        False: limit exceeded (rejected)
        None: Redis not configured or error occurred (caller should fallback to in-memory)
    """
    global _logged_redis_failure
    client = get_redis_client()
    if client is None:
        return None

    redis_key = f"rl:{key}"
    try:
        pipe = client.pipeline()
        pipe.incr(redis_key)
        pipe.expire(redis_key, window)
        res = await pipe.execute()
        current_count = int(res[0])
        return current_count <= limit
    except Exception as e:
        if not _logged_redis_failure:
            logger.warning(f"Redis rate limiting failed ({e}); falling back to in-memory sliding window.")
            _logged_redis_failure = True
        return None
