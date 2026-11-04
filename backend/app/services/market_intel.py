"""Honest market-intelligence derived from the platform's own verified inventory.

Doctrine: honest metrics over fabricated scores. Previously the trending /
market-insights / valuation endpoints returned hard-coded real-world numbers
("14.2k searches this week", "avg ₹10,450/sqft", "comparables_count=24",
"+8.2% YoY") that no data source backed. This service computes the same
signals from ACTIVE listings/properties we actually hold, and — where the data
genuinely does not exist (search volume, future infrastructure, price history)
— returns an explicit "insufficient"/empty result instead of inventing one.

Every returned figure carries provenance so callers can label it honestly:
  - data_source:  what the number was computed from
  - sample_size:  how many listings backed it
  - as_of:        computation timestamp (ISO)

Privacy note: CRM Leads are workspace-private buyer intent. This module never
reads them, so nothing here can leak another tenant's waitlist.
"""

from datetime import datetime, timedelta, timezone
from statistics import median
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.models.property import Listing, ListingStatus, Property, PropertyType

# A trend claim needs at least this many comparable listings on each side of the
# recent/older split; below it we report "insufficient_history" honestly.
MIN_TREND_SAMPLES = 5
RECENT_WINDOW_DAYS = 90
# Percent change inside this band is reported as "stable" rather than a move.
STABLE_BAND_PCT = 2.0

# Reference price-per-sqft bands used ONLY as a labelled fallback when a city
# has no comparable active listings of its own. Denominated in the country's
# currency. This is a heuristic, surfaced as such — never passed off as a read.
REFERENCE_PPSF: Dict[str, float] = {
    "IN": 9200.0,
    "AE": 1450.0,
    "UK": 650.0,
    "SG": 1800.0,
    "US": 450.0,
}
DEFAULT_REFERENCE_PPSF = 450.0

CURRENCY_BY_COUNTRY: Dict[str, str] = {
    "IN": "INR", "AE": "AED", "UK": "GBP", "SG": "SGD", "US": "USD",
}
DEFAULT_CURRENCY = "USD"


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _aware(dt: Optional[datetime]) -> Optional[datetime]:
    """SQLite hands back tz-naive datetimes; normalize before comparing."""
    if dt is None:
        return None
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


def _effective_ppsf(
    asking_price: Optional[float], price_per_sqft: Optional[float],
    built: Optional[float], carpet: Optional[float], plot: Optional[float],
) -> Optional[float]:
    if price_per_sqft and price_per_sqft > 0:
        return float(price_per_sqft)
    area = built or carpet or plot
    if asking_price and area and area > 0:
        return float(asking_price) / float(area)
    return None


def _country_currency(country_code: Optional[str]) -> str:
    return CURRENCY_BY_COUNTRY.get((country_code or "").upper(), DEFAULT_CURRENCY)


async def _active_rows(
    db: AsyncSession,
    city: Optional[str] = None,
    country_code: Optional[str] = None,
    property_type: Optional[PropertyType] = None,
):
    """ACTIVE listings joined to their property, filtered by the requested
    micro-market. Kept to a compact column set so aggregation stays cheap."""
    stmt = (
        select(
            Property.city,
            Property.society_name,
            Property.address_line1,
            Property.country_code,
            Property.built_up_area_sqft,
            Property.carpet_area_sqft,
            Property.plot_area_sqft,
            Listing.asking_price,
            Listing.price_per_sqft,
            Listing.inquiry_count,
            Listing.view_count,
            Listing.created_at,
        )
        .join(Property, Listing.property_id == Property.id)
        .where(Listing.status == ListingStatus.ACTIVE)
    )
    conds = []
    if city:
        conds.append(Property.city.ilike(f"%{city}%"))
    if country_code:
        conds.append(Property.country_code == country_code.upper())
    if property_type is not None:
        conds.append(Property.property_type == property_type)
    if conds:
        stmt = stmt.where(*conds)
    res = await db.execute(stmt)
    return res.all()


# ---------------------------------------------------------------------------
# Public signals
# ---------------------------------------------------------------------------

def confidence_from_sample(sample_size: int) -> str:
    if sample_size >= 10:
        return "high"
    if sample_size >= 4:
        return "medium"
    return "low"


async def valuation_basis(
    db: AsyncSession,
    city: Optional[str] = None,
    country_code: Optional[str] = None,
    property_type: Optional[PropertyType] = None,
) -> Tuple[float, str, int, str]:
    """Resolve the comparable set an AVM is computed from and report BOTH the
    median price/sqft and the sample size from that ONE row set, so a valuation can
    never present a comparable count that disagrees with its data_source - the bug
    where "2 comparables" sat beside "no local comparable listings available", a
    reference band dressed up as an evidence-backed reading.

    Scoped strictly to the caller's city AND country. A fallback that widened the
    scope for the count but not for the rate is exactly what let the two disagree,
    and pulling another market's listings in would also mix currencies (4,000,000
    AED is not 4,000,000 INR). When the requested scope holds no comparable, the
    number is a labelled reference band and the count is honestly zero.

    Returns (price_per_sqft, data_source, sample_size, scope)."""
    scope = "city~%s / country~%s" % (city or "-", (country_code or "-").upper())
    rows = await _active_rows(db, city=city, country_code=country_code, property_type=property_type)
    values = [
        v for v in (
            _effective_ppsf(
                r.asking_price, r.price_per_sqft,
                r.built_up_area_sqft, r.carpet_area_sqft, r.plot_area_sqft,
            ) for r in rows
        ) if v
    ]
    if values:
        return round(float(median(values)), 2), "comparable_active_listings", len(values), scope
    ref = REFERENCE_PPSF.get((country_code or "").upper(), DEFAULT_REFERENCE_PPSF)
    return ref, "reference_heuristic_no_local_comparables", 0, scope


async def price_trend(
    db: AsyncSession,
    city: Optional[str] = None,
    country_code: Optional[str] = None,
) -> Dict[str, Any]:
    """Honest trend from listing-creation cohorts (recent vs older price/sqft).
    If either side lacks samples, report insufficient_history rather than a
    fabricated percentage."""
    rows = await _active_rows(db, city=city, country_code=country_code)
    cutoff = _now() - timedelta(days=RECENT_WINDOW_DAYS)
    recent, older = [], []
    for r in rows:
        v = _effective_ppsf(
            r.asking_price, r.price_per_sqft,
            r.built_up_area_sqft, r.carpet_area_sqft, r.plot_area_sqft,
        )
        if not v:
            continue
        created = _aware(r.created_at)
        if created is None:
            continue
        (recent if created >= cutoff else older).append(v)

    if len(recent) < MIN_TREND_SAMPLES or len(older) < MIN_TREND_SAMPLES:
        return {
            "label": "insufficient_history",
            "change_pct": None,
            "recent_samples": len(recent),
            "older_samples": len(older),
            "note": f"Need >= {MIN_TREND_SAMPLES} comparable listings in both the "
                    f"last {RECENT_WINDOW_DAYS} days and the prior window to estimate a trend.",
        }
    r_med, o_med = median(recent), median(older)
    change = 0.0 if o_med == 0 else round((r_med - o_med) / o_med * 100.0, 1)
    if change > STABLE_BAND_PCT:
        label = "rising"
    elif change < -STABLE_BAND_PCT:
        label = "falling"
    else:
        label = "stable"
    return {
        "label": label,
        "change_pct": change,
        "recent_samples": len(recent),
        "older_samples": len(older),
        "note": f"Median price/sqft over {RECENT_WINDOW_DAYS}-day cohorts "
                f"(recent {len(recent)} vs prior {len(older)} comparable listings).",
    }


async def trending_markets(
    db: AsyncSession, country_code: Optional[str] = None, limit: int = 6,
) -> List[Dict[str, Any]]:
    """Real micro-market popularity ranked by platform engagement we actually
    record (inquiries + views on ACTIVE listings) — not invented search counts."""
    stmt = (
        select(
            Property.city,
            Property.society_name,
            Property.address_line1,
            Property.country_code,
            func.count(Listing.id).label("listings"),
            func.coalesce(func.sum(Listing.inquiry_count), 0).label("inquiries"),
            func.coalesce(func.sum(Listing.view_count), 0).label("views"),
        )
        .join(Property, Listing.property_id == Property.id)
        .where(Listing.status == ListingStatus.ACTIVE)
        .group_by(Property.city, Property.society_name, Property.address_line1, Property.country_code)
    )
    if country_code:
        stmt = stmt.where(Property.country_code == country_code.upper())
    res = await db.execute(stmt)

    markets = []
    for r in res.all():
        inquiries = int(r.inquiries or 0)
        views = int(r.views or 0)
        markets.append({
            "name": r.society_name or r.address_line1 or r.city or "Unknown",
            "city": r.city,
            "country": r.country_code,
            "active_listings": int(r.listings or 0),
            "inquiries": inquiries,
            "views": views,
            # Honest replacement for the fabricated "14.2k searches" field.
            "searches": f"{inquiries} inquiries · {views} views",
            "engagement": inquiries + views,
            "data_source": "platform_active_listing_engagement",
        })

    markets.sort(key=lambda m: (m["engagement"], m["active_listings"]), reverse=True)
    return markets[:limit]


async def market_insights(
    db: AsyncSession, city: str, country_code: Optional[str] = None,
) -> Dict[str, Any]:
    """All market-intelligence figures for one city, computed from real data and
    stamped with provenance. No hardcoded averages, no invented demand score."""
    rows = await _active_rows(db, city=city, country_code=country_code)
    sample = len(rows)

    ppsf_vals, inquiries, views = [], 0, 0
    by_locality: Dict[str, List[float]] = {}
    for r in rows:
        v = _effective_ppsf(
            r.asking_price, r.price_per_sqft,
            r.built_up_area_sqft, r.carpet_area_sqft, r.plot_area_sqft,
        )
        inquiries += int(r.inquiry_count or 0)
        views += int(r.view_count or 0)
        if v:
            ppsf_vals.append(v)
            locality = r.society_name or r.address_line1 or r.city or "Unknown"
            by_locality.setdefault(locality, []).append(v)

    avg_ppsf = round(float(median(ppsf_vals)), 2) if ppsf_vals else None
    engagement_per_listing = round((inquiries + views) / sample, 2) if sample else 0.0
    trend = await price_trend(db, city=city, country_code=country_code)

    micro = sorted(
        (
            {
                "locality": loc,
                "avg_sqft": round(float(median(vals)), 2),
                "sample_size": len(vals),
            }
            for loc, vals in by_locality.items()
        ),
        key=lambda m: m["avg_sqft"],
        reverse=True,
    )[:3]

    has_history = trend["label"] != "insufficient_history"
    change = trend["change_pct"]
    if has_history:
        price_trend_text = f"{trend['label']} ({change:+.1f}% over {RECENT_WINDOW_DAYS}-day cohorts)"
    else:
        price_trend_text = "insufficient verified history"

    # Demand score kept on the same 0-10 scale the UI expects, but derived from
    # real engagement intensity instead of a fixed 8.7.
    demand_score = round(min(10.0, engagement_per_listing), 1)
    if sample == 0:
        supply_status = "no_active_listings"
    elif inquiries > sample * 2:
        supply_status = "demand_exceeds_supply"
    elif inquiries < max(1, sample // 2):
        supply_status = "supply_surplus"
    else:
        supply_status = "balanced"

    return {
        "city": city,
        "country": (country_code or "").upper() or None,
        "avg_price_sqft": avg_ppsf,
        "currency": _country_currency(country_code),
        "price_trend": price_trend_text,
        "price_trend_label": trend["label"],
        "price_trend_change_pct": change,
        "demand_score": demand_score,
        "supply_status": supply_status,
        "top_performing_micro_markets": micro,
        # Honest: we have no verified infrastructure feed, so we surface none.
        "infrastructure_catalysts": [],
        "provenance": {
            "data_source": "platform_active_listings",
            "sample_size": sample,
            "avg_price_sqft_sample": len(ppsf_vals),
            "has_enough_history": has_history,
            "as_of": _now().isoformat(),
            "note": "All figures computed from ACTIVE verified listings on this "
                    "platform. Not an external market index.",
        },
    }
