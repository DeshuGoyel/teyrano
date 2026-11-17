"""Consent-only public contract, deliberately separate from /api/v1/listings."""
from datetime import datetime, timezone
import os
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.config import settings
from app.models.property import Listing, ListingStatus, Property, VerificationEvent, VerificationLevel
from app.models.listing_publication import ListingPublication
from app.schemas.public_listings import ListingQuery, PublicListingItem, PublicListingsResponse

router = APIRouter(tags=["Consented listings"])


def listing_query(request: Request) -> ListingQuery:
    # Local validation gives this contract 400 without changing FastAPI's existing
    # 422 behavior on any other endpoint. SQL values remain bound parameters.
    try:
        return ListingQuery.model_validate({
            name: request.query_params[name] for name in ListingQuery.model_fields
            if name in request.query_params
        })
    except ValidationError as exc:
        errors = [{"field": ".".join(map(str, e["loc"])), "message": e["msg"]} for e in exc.errors()]
        raise HTTPException(400, detail=errors) from exc


@router.get(
    "/api/listings", response_model=PublicListingsResponse,
    responses={400: {"description": "Invalid query parameters"}},
    # Derive docs from the same Pydantic model used at runtime. Parsing is local
    # so FastAPI's global validation behavior remains untouched.
    openapi_extra={"parameters": [
        {"name": name, "in": "query", "required": False, "schema": schema}
        for name, schema in ListingQuery.model_json_schema()["properties"].items()
    ]},
)
async def get_public_listings(
    query: ListingQuery = Depends(listing_query), db: AsyncSession = Depends(get_db),
):
    """Only explicitly consented, non-demo, publicly published listings.

    A trusted review process must populate listing_publications; existing imports,
    fixtures and ACTIVE rows are not backfilled. An empty_reason is null when the
    page has items; total counts all eligible records matching the filters.
    """
    if settings.DEMO_MODE or os.environ.get("INVENTORY_IS_DEMO", "").strip().lower() in ("1", "true", "yes"):
        return PublicListingsResponse(items=[], page=query.page, total=0, empty_reason="no_authorized_listings")
    # The reason describes whether consented inventory exists at all, independently
    # of filters or publication visibility. It never exposes a hidden row's identity.
    any_authorized = bool(await db.scalar(select(select(ListingPublication.listing_id).where(
        ListingPublication.consent_verified.is_(True), ListingPublication.is_demo.is_(False),
    ).exists())))
    base = (
        select(Listing, Property, ListingPublication)
        .join(Property, Listing.property_id == Property.id)
        .join(ListingPublication, ListingPublication.listing_id == Listing.id)
        .where(ListingPublication.consent_verified.is_(True), ListingPublication.is_demo.is_(False),
               Listing.status == ListingStatus.ACTIVE,
               Property.city.isnot(None), Property.country_code.isnot(None))
    )
    filtered = base
    if query.country:
        filtered = filtered.where(func.upper(Property.country_code) == query.country.upper())
    if query.city:
        filtered = filtered.where(func.lower(func.trim(Property.city)) == query.city.strip().lower())
    total = await db.scalar(select(func.count()).select_from(filtered.subquery()))
    offset = (query.page - 1) * query.limit
    rows = [] if offset >= total else (await db.execute(
        filtered.order_by(Listing.updated_at.desc(), Listing.id).offset(offset).limit(query.limit)
    )).all()
    property_ids = [prop.id for _, prop, _ in rows]
    checks: dict[str, set[str]] = {}
    if property_ids:
        events = (await db.scalars(select(VerificationEvent).where(
            VerificationEvent.property_id.in_(property_ids),
        ).order_by(VerificationEvent.verified_at.desc(), VerificationEvent.id.desc()))).all()
        seen = set()
        now = datetime.now(timezone.utc)
        for event in events:
            key = (event.property_id, event.field_verified)
            if key in seen:
                continue
            seen.add(key)
            expiry = event.expires_at
            if expiry is not None and expiry.tzinfo is None:
                expiry = expiry.replace(tzinfo=timezone.utc)
            verified_at = event.verified_at
            if verified_at.tzinfo is None:
                verified_at = verified_at.replace(tzinfo=timezone.utc)
            if (event.evidence_level in (VerificationLevel.SOURCE_CHECKED, VerificationLevel.PROFESSIONAL_REVIEWED)
                    and event.reviewer_id and event.source_name and event.source_name.strip()
                    and (expiry is None or expiry > now) and verified_at <= now):
                checks.setdefault(event.property_id, set()).add(event.field_verified)
    items = []
    for listing, prop, publication in rows:
        updated = max(value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value
                      for value in (listing.updated_at, prop.updated_at, publication.updated_at))
        items.append(PublicListingItem(
            id=listing.id, title=prop.title,
            price={"amount": listing.asking_price, "currency": listing.currency},
            location={"city": prop.city, "country": prop.country_code,
                      "approx_lat": publication.approx_lat, "approx_lng": publication.approx_lng},
            source=publication.source, last_updated=updated,
            checks_done=sorted(checks.get(prop.id, set())),
            status="available" if publication.is_available is True else "unknown",
        ))
    return PublicListingsResponse(items=items, page=query.page, total=total,
        empty_reason=None if items else "filters_no_match" if any_authorized else "no_authorized_listings")
