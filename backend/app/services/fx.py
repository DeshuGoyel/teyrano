"""Cross-currency value normalisation.

Teyrano is a multi-country marketplace: a single search or bid board can mix
INR, AED, USD, GBP and SGD. Ranking paid placement or sealed bids by the raw
number is therefore wrong — 5,000 USD outranks 100,000 INR in reality but not
by raw value. Every ranking path funnels through here so ordering is done on a
common USD-equivalent basis.

The rates are static *reference* conversions (not a live feed) and are the single
source of truth for ranking only. They never change a stored price — the API
still returns each amount in its original currency; we convert solely to
compare. Update this table from a real FX source when billing goes live.
"""

from typing import Dict

from sqlalchemy import case, func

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
