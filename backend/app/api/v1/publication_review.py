"""Platform-admin-only consent decisions; no ownership/verification is inferred."""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.rbac import require_platform_admin, log_audit_event
from app.models.models import User
from app.models.property import Listing, Property
from app.models.listing_publication import ListingPublication
from app.schemas.publication_review import PublicationDecision, PublicationReviewItem, PublicationReviewQueue
from app.services.market_centroids import centroid_for

router = APIRouter(prefix="/admin/listing-publications", tags=["Publication consent review"])


def review_item(listing, prop, publication):
    return PublicationReviewItem(
        listing_id=listing.id, title=prop.title, city=prop.city, country=prop.country_code,
        listing_status=listing.status.value, consent_verified=bool(publication and publication.consent_verified),
        source=publication.source if publication else None,
        is_available=publication.is_available if publication else None,
        is_demo=bool(publication and publication.is_demo),
        location_supported=centroid_for(prop.city, prop.country_code) is not None,
        reviewed_at=publication.reviewed_at if publication else None,
        evidence_reference=publication.consent_reference if publication else None,
        review_reason=publication.review_reason if publication else None,
    )


@router.get("", response_model=PublicationReviewQueue)
async def review_queue(
    page: int = Query(1, ge=1), limit: int = Query(20, ge=1, le=50),
    current_admin: User = Depends(require_platform_admin), db: AsyncSession = Depends(get_db),
):
    base = select(Listing, Property, ListingPublication).join(Property, Listing.property_id == Property.id).outerjoin(
        ListingPublication, ListingPublication.listing_id == Listing.id)
    total = await db.scalar(select(func.count()).select_from(base.subquery()))
    offset = (page - 1) * limit
    rows = [] if offset >= total else (await db.execute(base.order_by(Listing.created_at.desc(), Listing.id)
                                                       .offset(offset).limit(limit))).all()
    return PublicationReviewQueue(items=[review_item(*row) for row in rows], page=page, limit=limit, total=total)


@router.put("/{listing_id}", response_model=PublicationReviewItem)
async def decide_publication(
    listing_id: str, payload: PublicationDecision,
    current_admin: User = Depends(require_platform_admin), db: AsyncSession = Depends(get_db),
):
    row = (await db.execute(select(Listing, Property).join(Property, Listing.property_id == Property.id)
                           .where(Listing.id == listing_id).with_for_update())).first()
    if not row:
        raise HTTPException(404, "Listing not found")
    listing, prop = row
    publication = await db.get(ListingPublication, listing_id)
    if payload.decision == "approve":
        if publication and publication.is_demo:
            raise HTTPException(409, "Demo listings cannot be approved for the consent-only feed")
        center = centroid_for(prop.city, prop.country_code)
        if center is None:
            raise HTTPException(409, "A curated public city center is required; private home coordinates are never used")
        if payload.source == "agent-provided" and not listing.agent_id:
            raise HTTPException(409, "Agent-provided consent requires a named agent on the listing")
        if payload.source == "owner-provided" and listing.seller_id != prop.owner_id:
            raise HTTPException(409, "Owner-provided consent requires the property owner to be the listing seller")
        if not publication:
            publication = ListingPublication(listing_id=listing_id, source=payload.source,
                                             approx_lat=center[0], approx_lng=center[1])
            db.add(publication)
        publication.source = payload.source
        publication.approx_lat, publication.approx_lng = center
        publication.consent_verified = True
        publication.is_available = payload.is_available
    else:
        if not publication:
            raise HTTPException(404, "No publication consent record exists")
        publication.consent_verified = False
        publication.is_available = None
    publication.reviewed_by = current_admin.id
    publication.reviewed_at = datetime.now(timezone.utc)
    publication.consent_reference = payload.evidence_reference
    publication.review_reason = payload.reason
    await db.flush()
    # This helper commits the decision and append-only audit event together.
    # Evidence references and human notes stay out of general audit metadata.
    await log_audit_event(db, current_admin.id, f"listing.publication.{payload.decision}", "listing",
                          {"listing_id": listing_id, "source": publication.source})
    await db.refresh(publication)
    return review_item(listing, prop, publication)
