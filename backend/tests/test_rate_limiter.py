"""The limiter must do what the comment says.

Three claims are pinned here:
1. A client gets its configured budget per window and is refused afterwards
   (429), while other clients keep their own budget.
2. The counter table is swept, so a stream of unique IPs cannot grow memory
   without bound - the exact "slow memory DoS" the review flagged.
3. The in-process limitation is **stated**, once, in production: with several
   workers each one enforces its own budget, and saying nothing would let an
   operator believe the configured limit is cluster-wide.
"""
import pytest

from app.core import middleware
from app.core.config import settings


def test_consume_enforces_the_budget_and_resets_after_the_window():
    store = {}
    now = 1000.0

    for _ in range(3):
        assert middleware.consume(store, "1.2.3.4", 3, now) is True
    assert middleware.consume(store, "1.2.3.4", 3, now) is False

    # A second client is unaffected by the first one's budget.
    assert middleware.consume(store, "5.6.7.8", 3, now) is True

    # Once the window has passed the budget is restored.
    assert middleware.consume(store, "1.2.3.4", 3, now + 61) is True


def test_sweep_drops_expired_keys_only():
    store = {"fresh": (1, 1000.0), "stale": (1, 900.0)}

    removed = middleware.sweep_stale(store, now=1000.0)

    assert removed == 1
    assert set(store) == {"fresh"}


def test_consume_sweeps_once_the_table_passes_the_threshold(monkeypatch):
    monkeypatch.setattr(middleware, "_SWEEP_THRESHOLD", 2)
    store = {"stale-a": (1, 0.0), "stale-b": (1, 0.0)}

    assert middleware.consume(store, "new", 10, now=1000.0) is True

    assert set(store) == {"new"}, "expired keys must not accumulate past the threshold"


def test_production_limitation_is_logged_once(monkeypatch, caplog):
    monkeypatch.setattr(middleware, "_production_note_logged", False)

    with caplog.at_level("WARNING", logger="app.core.middleware"):
        middleware.note_production_limitation()
        middleware.note_production_limitation()

    notes = [r for r in caplog.records if "per-process" in r.getMessage()]
    assert len(notes) == 1, "the warning must not be repeated on every request"


@pytest.mark.asyncio
async def test_requests_are_refused_with_429_past_the_budget(async_client, monkeypatch):
    # conftest relaxes the limits for the rest of the suite; tighten this one.
    middleware.client_request_counts.clear()
    monkeypatch.setattr(settings, "RATE_LIMIT_PER_MINUTE", 2)

    codes = [(await async_client.get("/")).status_code for _ in range(3)]

    assert codes == [200, 200, 429]
