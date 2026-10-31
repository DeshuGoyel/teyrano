from typing import List, Optional, Dict, Any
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


@router.post("/properties", response_model=ListingSearchResults)
async def advanced_property_search(
    filters: PropertySearchRequest,
    db: AsyncSession = Depends(get_db),
):
    """Multi-dimensional search: geospatial, budget range, Vastu facing, society DNA."""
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
    if filters.min_price is not None:
        stmt = stmt.where(Listing.asking_price >= filters.min_price)
    if filters.max_price is not None:
        stmt = stmt.where(Listing.asking_price <= filters.max_price)
    if filters.min_bedrooms is not None:
        stmt = stmt.where(Property.bedrooms >= filters.min_bedrooms)
    if filters.max_bedrooms is not None:
        stmt = stmt.where(Property.bedrooms <= filters.max_bedrooms)
    if filters.facing:
        stmt = stmt.where(Property.facing.ilike(f"%{filters.facing}%"))

    # Count
    count_stmt = select(func.count()).select_from(stmt.subquery())
    total_res = await db.execute(count_stmt)
    total = total_res.scalar() or 0

    page = filters.page or 1
    page_size = filters.page_size or 20

    if filters.sort_by == "price_asc":
        stmt = stmt.order_by(Listing.asking_price.asc())
    elif filters.sort_by == "price_desc":
        stmt = stmt.order_by(Listing.asking_price.desc())
    else:
        stmt = stmt.order_by(Listing.listing_health_score.desc(), Listing.created_at.desc())

    stmt = stmt.offset((page - 1) * page_size).limit(page_size).options(selectinload(Listing.property))
    result = await db.execute(stmt)
    items = result.scalars().all()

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
