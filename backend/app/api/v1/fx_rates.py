"""Public FX reference endpoint.

Exposes the current USD-per-unit multipliers used for cross-currency ranking and
for annotating billing receipts, together with an honest ``source`` flag so a
caller knows whether the numbers are a live feed or the static fallback. This is
non-sensitive reference data and intentionally unauthenticated.
"""

from fastapi import APIRouter

from app.services import fx

router = APIRouter(prefix="/fx", tags=["FX Rates"])


@router.get("/latest")
async def latest_rates():
    """USD value of one unit of each tracked currency.

    ``source`` is ``live`` (fresh/cached feed), ``live_stale`` (feed down, prior
    value reused), or ``static`` (never reached the feed — reference table)."""
    rates, source, as_of = await fx.get_latest_rates()
    return {
        "base": "USD",
        "usd_per_unit": rates,
        "source": source,
        "as_of": as_of,
        "note": "usd_per_unit = USD value of 1 unit of the currency. Ranking uses the static table; this feed informs billing receipts.",
    }
