"""Rate limiting & Redis shared store test suite (Phase 3).

Verifies:
1. In-memory sliding window fallback when Redis is unconfigured or unreachable.
2. Redis-backed shared rate limiter using atomic INCR + EXPIRE.
3. Transparent fallback: Redis exceptions do not crash request pipeline.
4. Truth in /health:
   - "connected" when Redis ping succeeds
   - "unavailable" when connection fails
   - "not_configured" when REDIS_URL is not set
"""

from unittest.mock import AsyncMock, MagicMock, patch
import pytest
from httpx import AsyncClient

from app.core.config import settings
from app.core.middleware import (
    client_request_counts,
    consume,
    sweep_stale,
)
from app.core.redis import (
    check_redis_health,
    consume_redis_rate_limit,
)

pytestmark = pytest.mark.asyncio


async def test_in_memory_sliding_window_budget_and_sweep():
    """Verify in-memory sliding window counts, enforces budget, and sweeps stale keys."""
    store = {}
    now = 1000.0

    # 3 allowed
    assert consume(store, "1.2.3.4", limit=3, now=now, window=60) is True
    assert consume(store, "1.2.3.4", limit=3, now=now + 5, window=60) is True
    assert consume(store, "1.2.3.4", limit=3, now=now + 10, window=60) is True

    # 4th rejected
    assert consume(store, "1.2.3.4", limit=3, now=now + 15, window=60) is False

    # Window expires -> reset
    assert consume(store, "1.2.3.4", limit=3, now=now + 65, window=60) is True

    # Sweep stale
    stale_count = sweep_stale(store, now=now + 200, window=60)
    assert stale_count == 1
    assert len(store) == 0


async def test_redis_consume_rate_limit_within_and_exceeding_budget():
    """Verify atomic Redis rate limiter INCR/EXPIRE behavior."""
    mock_pipeline = MagicMock()
    mock_pipeline.incr.return_value = mock_pipeline
    mock_pipeline.expire.return_value = mock_pipeline

    # Mock count = 2 (under limit of 5)
    mock_pipeline.execute = AsyncMock(return_value=[2, True])

    mock_client = MagicMock()
    mock_client.pipeline.return_value = mock_pipeline

    with patch("app.core.redis.get_redis_client", return_value=mock_client):
        allowed = await consume_redis_rate_limit("test-ip-1", limit=5, window=60)
        assert allowed is True
        mock_pipeline.incr.assert_called_once_with("rl:test-ip-1")
        mock_pipeline.expire.assert_called_once_with("rl:test-ip-1", 60)

        # Mock count = 6 (over limit of 5)
        mock_pipeline.execute = AsyncMock(return_value=[6, True])
        allowed_exceeded = await consume_redis_rate_limit("test-ip-1", limit=5, window=60)
        assert allowed_exceeded is False


async def test_redis_consume_falls_back_gracefully_on_error():
    """If Redis raises an exception, return None so middleware seamlessly falls back to in-memory."""
    mock_client = MagicMock()
    mock_client.pipeline.side_effect = Exception("Redis connection timeout")

    with patch("app.core.redis.get_redis_client", return_value=mock_client):
        result = await consume_redis_rate_limit("test-ip-error", limit=10, window=60)
        assert result is None


async def test_health_reports_redis_not_configured_when_no_url(async_client: AsyncClient):
    """When REDIS_URL is None or empty, /health honestly reports 'not_configured'."""
    with patch.object(settings, "REDIS_URL", None):
        state = await check_redis_health()
        assert state == "not_configured"

        res = await async_client.get("/api/v1/health")
        assert res.status_code == 200
        assert res.json()["redis"] == "not_configured"


async def test_health_reports_redis_connected_when_ping_succeeds(async_client: AsyncClient):
    """When REDIS_URL is set and ping succeeds, /health reports 'connected'."""
    mock_client = MagicMock()
    mock_client.ping = AsyncMock(return_value=True)

    with patch.object(settings, "REDIS_URL", "redis://localhost:6379/0"):
        with patch("app.core.redis.get_redis_client", return_value=mock_client):
            state = await check_redis_health()
            assert state == "connected"

            res = await async_client.get("/api/v1/health")
            assert res.status_code == 200
            assert res.json()["redis"] == "connected"


async def test_health_reports_redis_unavailable_when_ping_fails(async_client: AsyncClient):
    """When REDIS_URL is configured but Redis is unreachable, /health reports 'unavailable'."""
    mock_client = MagicMock()
    mock_client.ping = AsyncMock(side_effect=ConnectionError("Connection refused"))

    with patch.object(settings, "REDIS_URL", "redis://localhost:6379/0"):
        with patch("app.core.redis.get_redis_client", return_value=mock_client):
            state = await check_redis_health()
            assert state == "unavailable"

            res = await async_client.get("/api/v1/health")
            assert res.status_code == 200
            assert res.json()["redis"] == "unavailable"


async def test_cors_exposes_retry_after_on_rate_limited_responses(async_client: AsyncClient):
    """A browser can read Retry-After if the API supplies it, including on 429s."""
    from app.core.middleware import client_request_counts

    client_request_counts.clear()
    origin = settings.CORS_ORIGINS[0]
    headers = {"Origin": origin}
    with patch.object(settings, "RATE_LIMIT_PER_MINUTE", 1):
        first = await async_client.get("/api/v1/cors-rate-limit-probe", headers=headers)
        limited = await async_client.get("/api/v1/cors-rate-limit-probe", headers=headers)

    assert first.status_code == 404
    assert limited.status_code == 429
    assert limited.headers.get("access-control-allow-origin") == origin
    exposed = {header.strip().lower() for header in limited.headers.get("access-control-expose-headers", "").split(",")}
    assert "retry-after" in exposed
