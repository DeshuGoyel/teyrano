from typing import List, Optional, Dict, Any
import math
import re
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from sqlalchemy import func, or_
from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.models.property import Property, Listing, ListingStatus, PropertyType
from app.services import market_intel
from app.services.fx import to_usd, to_usd_sql
from app.schemas.property_os import (
    PropertySearchRequest,
    ListingSearchResults,
    ListingResponse,
)

router = APIRouter(prefix="/search", tags=["Search Engine"])


# Amounts a spoken Indian real-estate query can contain. Deliberately narrow:
# an amount we cannot read is reported as unread, never assumed.
_CRORE_RE = re.compile(r"(\d+(?:\.\d+)?)\s*(?:crores?|cr(?![a-z])|karor)")
_LAKH_RE = re.compile(r"(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?)")


def _extract_budget(text: str) -> Optional[float]:
    """Return the stated budget, or None when none was stated.

    The first version of this endpoint saw the word 'crore' anywhere and set the
    ceiling to ₹2,00,00,000 — so '10 crore farmhouses' was quietly filtered as
    'under 2 crore'. A wrong filter is worse than no filter: the caller sees
    plausible results and no error.
    """
    m = _CRORE_RE.search(text)
    if m:
        return float(m.group(1)) * 10_000_000
    m = _LAKH_RE.search(text)
    if m:
        return float(m.group(1)) * 100_000
    return None


def _bbox_bounds(lat: float, lng: float, radius_km: float):
    """Latitude/longitude box enclosing a ``radius_km`` circle around (lat, lng).

    The trig is done here in Python so the SQL stays a plain numeric BETWEEN on the
    geo columns — portable across SQLite and Postgres and index-friendly. It is only
    a cheap prefilter; the exact circle is enforced with a haversine check after."""
    d_lat = radius_km / 111.32
    cos_lat = max(0.01, abs(math.cos(math.radians(lat))))
    d_lng = radius_km / (111.32 * cos_lat)
    return lat - d_lat, lat + d_lat, lng - d_lng, lng + d_lng


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Great-circle distance in km, so a radius filter returns a circle, not a
    square: a home at a bounding-box corner is genuinely farther than radius_km and
    must be dropped, or the filter would over-claim."""
    R = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(min(1.0, a)))


@router.post("/properties", response_model=ListingSearchResults)
async def advanced_property_search(
    filters: PropertySearchRequest,
    db: AsyncSession = Depends(get_db),
):
    """Multi-dimensional listing search: geography (city / locality / lat-lng radius),
    budget range (normalised across currencies), area, bedrooms, Vastu facing and
    furnishing. Every filter the request schema accepts is applied; a filter that
    cannot be read leaves the corresponding rows out rather than being ignored.

    Price bounds are interpreted in ``filters.currency`` and compared on a
    USD-equivalent basis (see fx service), so a ₹-denominated home is judged against
    a USD ceiling correctly. Area falls back from carpet to built-up when only one
    is recorded, and a home with neither is excluded when an area bound is set — its
    area is unknown, so it cannot be said to satisfy the filter."""
    stmt = select(Listing).join(Property).where(Listing.status == ListingStatus.ACTIVE)

    if filters.country_code:
        stmt = stmt.where(Property.country_code == filters.country_code.upper())
    if filters.city:
        stmt = stmt.where(Property.city.ilike(f"%{filters.city}%"))
    if filters.locality:
        stmt = stmt.where(
            or_(
                Property.address_line1.ilike(f"%{filters.locality}%"),
                Property.society_name.ilike(f"%{filters.locality}%"),
            )
        )
    if filters.property_type:
        stmt = stmt.where(Property.property_type == filters.property_type)

    # Budget is read in the caller's declared currency and compared in USD, never
    # against the raw asking_price (a stored number in the listing's own currency).
    price_usd = to_usd_sql(Listing.asking_price, Listing.currency)
    if filters.min_price is not None:
        stmt = stmt.where(price_usd >= to_usd(filters.min_price, filters.currency))
    if filters.max_price is not None:
        stmt = stmt.where(price_usd <= to_usd(filters.max_price, filters.currency))

    if filters.min_bedrooms is not None:
        stmt = stmt.where(Property.bedrooms >= filters.min_bedrooms)
    if filters.max_bedrooms is not None:
        stmt = stmt.where(Property.bedrooms <= filters.max_bedrooms)
    if filters.facing:
        stmt = stmt.where(Property.facing.ilike(f"%{filters.facing}%"))

    if filters.furnishing:
        # Case-insensitive match against the stored furnishing token (an unanchored
        # substring would let "furnished" match every row; wrong is worse than empty).
        stmt = stmt.where(Property.furnishing.ilike(filters.furnishing))

    resolved_area = func.coalesce(Property.carpet_area_sqft, Property.built_up_area_sqft)
    if filters.min_area is not None:
        stmt = stmt.where(resolved_area >= filters.min_area)
    if filters.max_area is not None:
        stmt = stmt.where(resolved_area <= filters.max_area)

    geo_active = (
        filters.geo_lat is not None
        and filters.geo_lng is not None
        and filters.radius_km is not None
    )
    if geo_active:
        min_lat, max_lat, min_lng, max_lng = _bbox_bounds(
            filters.geo_lat, filters.geo_lng, filters.radius_km
        )
        stmt = stmt.where(
            Property.geo_lat.isnot(None),
            Property.geo_lng.isnot(None),
            Property.geo_lat >= min_lat,
            Property.geo_lat <= max_lat,
            Property.geo_lng >= min_lng,
            Property.geo_lng <= max_lng,
        )

    page = filters.page or 1
    page_size = filters.page_size or 20

    # The exact-circle refine needs the whole (bbox-narrowed) candidate set and
    # paginates in Python, so its honest total is only known after refinement; every
    # other path counts and paginates in SQL.
    if not geo_active:
        count_stmt = select(func.count()).select_from(stmt.subquery())
        total = (await db.execute(count_stmt)).scalar() or 0

    if filters.sort_by == "price_asc":
        stmt = stmt.order_by(price_usd.asc())
    elif filters.sort_by == "price_desc":
        stmt = stmt.order_by(price_usd.desc())
    else:
        stmt = stmt.order_by(Listing.listing_health_score.desc(), Listing.created_at.desc())

    stmt = stmt.options(selectinload(Listing.property))

    if geo_active:
        candidates = (await db.execute(stmt)).scalars().all()
        within = [
            it for it in candidates
            if it.property and it.property.geo_lat is not None and it.property.geo_lng is not None
            and _haversine_km(
                filters.geo_lat, filters.geo_lng, it.property.geo_lat, it.property.geo_lng
            ) <= filters.radius_km
        ]
        total = len(within)
        items = within[(page - 1) * page_size: page * page_size]
    else:
        items = (
            await db.execute(stmt.offset((page - 1) * page_size).limit(page_size))
        ).scalars().all()

    return ListingSearchResults(
        results=[ListingResponse.model_validate(it) for it in items],
        total=total,
        page=page,
        page_size=page_size,
        has_more=(page * page_size) < total,
    )


@router.post("/voice")
async def process_voice_search(
    query_text: str = Query(..., description="Transcript of a spoken search — produced by the caller; this endpoint does not decode audio"),
    language: str = Query("hi-IN"),
    db: AsyncSession = Depends(get_db),
):
    """
    Natural-language filter parser over a search transcript.
    Converts 'Gurgaon mein 3BHK chahiye metro paas 2 crore budget' into structured
    filter execution with a keyword matcher, not a model. There is no speech-to-text
    here: the caller supplies the text. Anything the matcher cannot read is listed
    in `not_understood` and no filter is applied for it — a budget is only filtered
    when the transcript actually states one.
    """
    query_lower = query_text.lower()
    detected_bedrooms = None
    detected_city = None
    detected_max_budget = None

    if "3bhk" in query_lower or "3 bhk" in query_lower:
        detected_bedrooms = 3
    elif "2bhk" in query_lower or "2 bhk" in query_lower:
        detected_bedrooms = 2
    elif "4bhk" in query_lower or "4 bhk" in query_lower:
        detected_bedrooms = 4

    if "gurgaon" in query_lower or "gurugram" in query_lower:
        detected_city = "Gurugram"
    elif "mumbai" in query_lower:
        detected_city = "Mumbai"
    elif "dubai" in query_lower:
        detected_city = "Dubai"

    # A budget is applied only when the transcript states an amount.
    detected_max_budget = _extract_budget(query_lower)

    # Execute search
    stmt = select(Listing).join(Property).where(Listing.status == ListingStatus.ACTIVE)
    if detected_city:
        stmt = stmt.where(Property.city.ilike(f"%{detected_city}%"))
    if detected_bedrooms:
        stmt = stmt.where(Property.bedrooms == detected_bedrooms)
    if detected_max_budget:
        stmt = stmt.where(Listing.asking_price <= detected_max_budget)

    stmt = stmt.limit(5).options(selectinload(Listing.property))
    res = await db.execute(stmt)
    matches = res.scalars().all()

    applied = [
        name for name, value in (
            ("city", detected_city),
            ("bedrooms", detected_bedrooms),
            ("max_budget", detected_max_budget),
        )
        if value is not None
    ]
    not_understood = [
        name for name, value in (
            ("city", detected_city),
            ("bedrooms", detected_bedrooms),
            ("budget", detected_max_budget),
        )
        if value is None
    ]

    return {
        "original_transcript": query_text,
        # Echoed from the caller. Nothing in this endpoint detects a language.
        "language_hint": language,
        "parsed_entities": {
            "city": detected_city,
            "bedrooms": detected_bedrooms,
            "max_budget": detected_max_budget,
            "currency": "INR" if detected_max_budget is not None else None,
        },
        "filters_applied": applied,
        "not_understood": not_understood,
        "note": (
            "No filter was recognised in this transcript, so the rows below are a "
            "sample of active listings — not matches for the request."
            if not applied else "Results satisfy: " + ", ".join(applied) + "."
        ),
        "matches_count": len(matches),
        "results": [ListingResponse.model_validate(m).model_dump() for m in matches],
    }


@router.get("/autocomplete")
async def autocomplete_locations(
    q: str = Query(..., min_length=2),
    country_code: Optional[str] = "IN",
    db: AsyncSession = Depends(get_db),
):
    """Instant typeahead for cities, localities, and gated residential societies."""
    stmt = (
        select(Property.city, Property.society_name)
        .where(
            or_(
                Property.city.ilike(f"%{q}%"),
                Property.society_name.ilike(f"%{q}%"),
                Property.address_line1.ilike(f"%{q}%"),
            )
        )
        .limit(10)
    )
    result = await db.execute(stmt)
    rows = result.all()

    suggestions = set()
    for city, society in rows:
        if city and q.lower() in city.lower():
            suggestions.add(f"{city}, India")
        if society and q.lower() in society.lower():
            suggestions.add(f"{society}, {city}")

    return {
        "query": q,
        "suggestions": sorted(list(suggestions))[:8],
    }


@router.get("/trending")
async def get_trending_searches(
    country_code: Optional[str] = Query(None, description="ISO alpha-2 to scope the ranking"),
    db: AsyncSession = Depends(get_db),
):
    """Top micro-markets ranked by REAL platform engagement on active listings
    (inquiries + views). Formerly returned invented search counts."""
    return await market_intel.trending_markets(db, country_code=country_code)


@router.get("/wanted")
async def list_wanted_listings():
    """Inverted waitlist of high-intent buyers.

    The data that would populate this (CRM Leads: preferred locations, budgets,
    requirements) is workspace-private buyer intent. Publishing it — even in
    aggregate — leaks other tenants' activity, and no anonymized public board
    exists yet. So we return an honest empty list instead of the previous
    fabricated sample waitlist."""
    return []
