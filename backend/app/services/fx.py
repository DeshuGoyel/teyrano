"""Cross-currency value normalisation.

Teyrano is a multi-country marketplace: a single search or bid board can mix
INR, AED, USD, GBP and SGD. Ranking paid placement or sealed bids by the raw
number is therefore wrong — 5,000 USD outranks 100,000 INR in reality but not
by raw value. Every ranking path funnels through here so ordering is done on a
common USD-equivalent basis.

The rates are static *reference* conversions used as an always-available
fallback and as the source for SQL-side ranking (a per-row live lookup is not
possible in ORDER BY). Billing surfaces additionally consult a live feed with a
short TTL cache that degrades gracefully to these static values when the
network/provider is unavailable. API still returns each stored amount in its
original currency; we convert only to compare or to annotate a receipt.
"""

import logging
import time
from datetime import datetime, timezone
from typing import Dict, Optional, Tuple

import httpx
from sqlalchemy import case, func

from app.core.config import settings

logger = logging.getLogger(__name__)

# 1 unit of <currency> expressed in USD. USD is the neutral comparison basis.
USD_RATES: Dict[str, float] = {
    "USD": 1.0,
    "INR": 0.012,
    "AED": 0.2722,
    "SAR": 0.2666,
    "QAR": 0.2745,
    "SGD": 0.7450,
    "GBP": 1.2700,
    "EUR": 1.0900,
    "CHF": 1.1100,
    "AUD": 0.6600,
    "CAD": 0.7300,
    "OMR": 2.6006,
}

DEFAULT_MULTIPLIER = 1.0  # unknown/blank currency is treated as the base unit


def usd_multiplier(currency: str) -> float:
    """Reference USD value of one unit of ``currency``."""
    return USD_RATES.get((currency or "").strip().upper(), DEFAULT_MULTIPLIER)


def to_usd(amount: float, currency: str) -> float:
    """Python-side normalisation for in-memory comparisons."""
    return float(amount) * usd_multiplier(currency)


def to_usd_sql(amount_column, currency_column):
    """SQL expression converting ``amount_column`` to a USD-equivalent using the
    row's own ``currency_column``, so ORDER BY can rank across currencies.

    Comparisons are case-insensitive (currency codes are stored inconsistently).
    Unknown currencies fall back to the raw amount * DEFAULT_MULTIPLIER so a
    missing rate degrades to same-currency behaviour instead of NULLing the
    sort key."""
    whens = [
        (func.upper(currency_column) == code, amount_column * mult)
        for code, mult in USD_RATES.items()
        if mult != DEFAULT_MULTIPLIER
    ]
    return case(*whens, else_=amount_column * DEFAULT_MULTIPLIER)


# ---------------------------------------------------------------------------
# Live FX feed (graceful, cached) — used by billing surfaces only.
# ---------------------------------------------------------------------------

# Free, key-less daily FX snapshot: rates are units-per-USD, so a currency's
# USD value is the reciprocal. Never blocks anything: on any error we keep the
# last good value or fall back to the static reference table.
FX_API_URL = getattr(settings, "FX_API_URL", "https://open.er-api.com/v6/latest/USD")
FX_TIMEOUT_SECONDS = float(getattr(settings, "FX_TIMEOUT_SECONDS", 5.0))
FX_CACHE_TTL_SECONDS = int(getattr(settings, "FX_CACHE_TTL_SECONDS", 300))

# In-process cache of USD-per-unit rates keyed to our known currency set.
_live_cache: Dict[str, object] = {"rates": None, "as_of": None, "fetched_ts": 0.0}


def _is_cache_fresh(now_ts: float) -> bool:
    return (
        _live_cache["rates"] is not None
        and (now_ts - float(_live_cache["fetched_ts"] or 0.0)) < FX_CACHE_TTL_SECONDS
    )


async def get_latest_rates(force_refresh: bool = False) -> Tuple[Dict[str, float], str, Optional[str]]:
    """Return ``(usd_per_unit_rates, source, as_of)``.

    ``source`` is "live" (fresh from the feed or a recently-cached fetch),
    "live_stale" (feed unreachable but a prior live value exists), or
    "static" (never fetched successfully — reference table)."""
    now = time.time()
    if not force_refresh and _is_cache_fresh(now):
        return dict(_live_cache["rates"]), "live", _live_cache["as_of"]

    try:
        async with httpx.AsyncClient(timeout=FX_TIMEOUT_SECONDS) as client:
            res = await client.get(FX_API_URL)
            res.raise_for_status()
            payload = res.json()
        units_per_usd = payload.get("rates") or {}
        rates: Dict[str, float] = {}
        for code, static_mult in USD_RATES.items():
            up = units_per_usd.get(code)
            if up and up > 0:
                rates[code] = round(1.0 / float(up), 6)
            else:
                rates[code] = static_mult
        if rates:
            as_of = payload.get("time_last_update_utc") or datetime.now(timezone.utc).isoformat()
            _live_cache.update(rates=rates, as_of=as_of, fetched_ts=now)
            return dict(rates), "live", as_of
        raise ValueError("empty rates payload")
    except Exception as exc:  # network/parse/timeout — degrade, never raise
        logger.warning(f"FX live feed unavailable, using fallback: {exc}")
        if _live_cache["rates"] is not None:
            return dict(_live_cache["rates"]), "live_stale", _live_cache["as_of"]
        return dict(USD_RATES), "static", None


async def usd_multiplier_live(currency: str) -> Tuple[float, str]:
    """USD value of one unit of ``currency`` from the live feed, falling back to
    the static reference. Returns ``(multiplier, source)``."""
    code = (currency or "").strip().upper()
    rates, source, _ = await get_latest_rates()
    if code in rates:
        return rates[code], source
    return USD_RATES.get(code, DEFAULT_MULTIPLIER), source
