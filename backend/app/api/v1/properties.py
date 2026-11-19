from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, or_
from app.core.database import get_db
from app.core.rbac import get_current_user, get_optional_user, log_audit_event
from app.models.models import User
from app.models.property import (
    Listing,
    ListingStatus,
    Property,
    PropertyMedia,
    PropertyDocument,
    VerificationEvent,
    ResidentReview,
    PropertyType,
    VerificationLevel,
)
from app.schemas.property_os import (
    PropertyCreate,
    PropertyUpdate,
    PropertyResponse,
    PropertyPublicItem,
    PropertyDetailResponse,
    PropertyMediaCreate,
    PropertyMediaResponse,
    PropertyDocumentCreate,
    PropertyDocumentResponse,
    VerificationEventCreate,
    VerificationEventResponse,
    ResidentReviewCreate,
    ResidentReviewResponse,
    ResidentReviewPublicItem,
)

router = APIRouter(prefix="/properties", tags=["Properties"])


async def _owned_property_or_404(db: AsyncSession, property_id: str, current_user: User) -> Property:
    """Load a property and require the caller to own it (or be a platform admin).

    Media, legal documents and verification events all feed the public trust
    surface, so a non-owner must never be able to attach evidence to — or inflate
    the trust of — somebody else's listing. This closes the cross-tenant forgery
    where any authenticated user could mark an arbitrary property "verified"."""
    prop = (await db.execute(
        select(Property).where(Property.id == property_id)
    )).scalar_one_or_none()
    if not prop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")
    if prop.owner_id != current_user.id and not getattr(current_user, "is_admin", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the property owner can modify its trust evidence",
        )
    return prop


# A home is public when its owner has published a listing on it. Until then the
# row exists for its owner alone: an unpublished address, gallery, registry check
# or review feed must not be readable because somebody knew which id to ask for.
_PUBLISHED_PROPERTY_IDS = select(Listing.property_id).where(Listing.status == ListingStatus.ACTIVE)


def _visibility_filter(viewer: Optional[User]):
    """SQL condition restricting ``Property`` rows to what this caller may read."""
    if viewer is None:
        return Property.id.in_(_PUBLISHED_PROPERTY_IDS)
    if getattr(viewer, "is_admin", False):
        # A platform admin works the review queue, where unpublished homes are the job.
        return Property.id.isnot(None)
    return or_(
        Property.id.in_(_PUBLISHED_PROPERTY_IDS),
        Property.owner_id == viewer.id,
    )


async def _visible_property_or_404(
    db: AsyncSession, property_id: str, viewer: Optional[User]
) -> Property:
    """Load a property this caller may see, or 404.

    404 and not 403 for a hidden one: answering "this home exists, but it is not
    yours" would itself publish the existence of an unpublished listing - the one
    fact the owner has not shared yet."""
    stmt = select(Property).where(Property.id == property_id).where(_visibility_filter(viewer))
    prop = (await db.execute(stmt)).scalar_one_or_none()
    if not prop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")
    return prop


@router.post("/", response_model=PropertyResponse, status_code=status.HTTP_201_CREATED)
async def create_property(
    payload: PropertyCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a new global property entry."""
    property_data = payload.model_dump()
    new_prop = Property(
        owner_id=current_user.id,
        **property_data,
    )
    db.add(new_prop)
    await db.commit()
    await db.refresh(new_prop)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="property.create",
        entity="property",
        metadata_info={"property_id": new_prop.id, "city": new_prop.city},
    )
    return new_prop


@router.get("/", response_model=List[PropertyPublicItem])
async def list_properties(
    country_code: Optional[str] = None,
    city: Optional[str] = None,
    property_type: Optional[PropertyType] = None,
    bedrooms: Optional[int] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    viewer: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    """Browse the published property catalogue with high-speed indexing.

    A visitor sees homes that have an ACTIVE listing and nothing else; a signed-in
    owner also sees their own unpublished rows; an admin sees all of them. The
    shape is ``PropertyPublicItem``, so no street address, coordinates, building
    name or owner id leaves this route - which is what it used to hand over for
    every row in the table, twenty at a time."""
    stmt = select(Property).where(_visibility_filter(viewer))
    if country_code:
        stmt = stmt.where(Property.country_code == country_code.upper())
    if city:
        stmt = stmt.where(Property.city.ilike(f"%{city}%"))
    if property_type:
        stmt = stmt.where(Property.property_type == property_type)
    if bedrooms:
        stmt = stmt.where(Property.bedrooms >= bedrooms)

    stmt = stmt.offset((page - 1) * page_size).limit(page_size).order_by(Property.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/{property_id}", response_model=PropertyDetailResponse)
async def get_property_detail(
    property_id: str,
    viewer: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    """Fetch the property passport: media, non-confidential evidence, reviews & verified events.

    This route is open to anyone, so everything it composes is a public shape: the
    home's own fields without address/geo/building name/owner id, documents without
    a file pointer or the uploader's id, verification events without ``raw_data`` or
    the reviewer's id, and reviews without the reviewer's id even when they signed
    them "anonymous". The owner reads those back from the owner-only routes and from
    ``/privacy/exports``. A home nobody has published yet is 404 here unless the
    caller owns it."""
    prop = await _visible_property_or_404(db, property_id, viewer)

    # Fetch associated data
    media_res = await db.execute(select(PropertyMedia).where(PropertyMedia.property_id == property_id).order_by(PropertyMedia.sort_order))
    docs_res = await db.execute(select(PropertyDocument).where(PropertyDocument.property_id == property_id, PropertyDocument.is_confidential == False))
    verif_res = await db.execute(select(VerificationEvent).where(VerificationEvent.property_id == property_id).order_by(VerificationEvent.verified_at.desc()))
    rev_res = await db.execute(select(ResidentReview).where(ResidentReview.property_id == property_id).order_by(ResidentReview.created_at.desc()))

    resp_dict = PropertyPublicItem.model_validate(prop).model_dump()
    resp_dict["media"] = media_res.scalars().all()
    resp_dict["documents"] = docs_res.scalars().all()
    resp_dict["verifications"] = verif_res.scalars().all()
    resp_dict["reviews"] = rev_res.scalars().all()
    return resp_dict


@router.put("/{property_id}", response_model=PropertyResponse)
async def update_property(
    property_id: str,
    payload: PropertyUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update property metadata (owner or authorized agent only)."""
    stmt = select(Property).where(Property.id == property_id)
    result = await db.execute(stmt)
    prop = result.scalar_one_or_none()
    if not prop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")
    if prop.owner_id != current_user.id and not getattr(current_user, "is_admin", False):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only owner or admin can modify property")

    update_dict = payload.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        setattr(prop, key, value)

    await db.commit()
    await db.refresh(prop)
    return prop


@router.delete("/{property_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_property(
    property_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Remove property listing."""
    stmt = select(Property).where(Property.id == property_id)
    result = await db.execute(stmt)
    prop = result.scalar_one_or_none()
    if not prop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")
    if prop.owner_id != current_user.id and not getattr(current_user, "is_admin", False):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only owner or admin can delete property")

    await db.delete(prop)
    await db.commit()
    return None


@router.post("/{property_id}/media", response_model=PropertyMediaResponse, status_code=status.HTTP_201_CREATED)
async def add_property_media(
    property_id: str,
    payload: PropertyMediaCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Attach media asset (photo, 3D tour, drone, schematic floor plan) to property.

    Owner-only: media shapes the public passport, so a stranger cannot inject
    assets onto someone else's listing."""
    await _owned_property_or_404(db, property_id, current_user)

    data = payload.model_dump()
    data.pop("property_id", None)  # path id is authoritative; avoid duplicate kwarg
    new_media = PropertyMedia(property_id=property_id, **data)
    db.add(new_media)
    await db.commit()
    await db.refresh(new_media)
    return new_media


@router.get("/{property_id}/media", response_model=List[PropertyMediaResponse])
async def list_property_media(
    property_id: str,
    viewer: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    """Fetch gallery assets for virtual walk-throughs.

    The gallery is the marketing surface, so it follows the same visibility rule as
    the passport: published, or the owner's own. Before that, a draft home's photos
    were listable by anyone who had its id."""
    await _visible_property_or_404(db, property_id, viewer)
    stmt = select(PropertyMedia).where(PropertyMedia.property_id == property_id).order_by(PropertyMedia.sort_order)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/{property_id}/documents", response_model=PropertyDocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_property_document(
    property_id: str,
    payload: PropertyDocumentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload legal/structural verification documents. Owner-only — evidence
    attached to a property's passport must come from its owner (or an admin)."""
    await _owned_property_or_404(db, property_id, current_user)

    data = payload.model_dump()
    data.pop("property_id", None)
    new_doc = PropertyDocument(property_id=property_id, uploaded_by=current_user.id, **data)
    db.add(new_doc)
    await db.commit()
    await db.refresh(new_doc)
    return new_doc


@router.get("/{property_id}/documents", response_model=List[PropertyDocumentResponse])
async def list_property_documents(
    property_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List verified title, tax, and structural certificates - owner/admin only.

    This returns ``file_url``, ``file_name``, ``uploaded_by`` and the owner's own
    notes for every document, confidential or not, so it is the owner's view of
    their evidence vault. It used to accept any signed-in caller, which put a
    stranger one id away from the pointer to somebody else's title deed; the
    public says only that a document type was verified, on ``/{property_id}``."""
    await _owned_property_or_404(db, property_id, current_user)
    stmt = select(PropertyDocument).where(PropertyDocument.property_id == property_id)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/{property_id}/verify", response_model=VerificationEventResponse, status_code=status.HTTP_201_CREATED)
async def record_verification_event(
    property_id: str,
    payload: VerificationEventCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Log an official title, RERA, or local registry check event.

    Owner/admin only: this advances the property's public trust badge, so it is
    exactly the "fake guarantee" attack surface if left open — a stranger must
    never be able to mark someone else's property verified. The authoritative
    7-badge flow lives in /verifications; this endpoint records the owner's own
    registry evidence."""
    prop = await _owned_property_or_404(db, property_id, current_user)

    data = payload.model_dump()
    data.pop("property_id", None)
    event = VerificationEvent(property_id=property_id, reviewer_id=current_user.id, **data)
    db.add(event)
    
    # Update property verification level if higher confidence
    if payload.evidence_level == VerificationLevel.PROFESSIONAL_REVIEWED:
        prop.is_verified = True
        prop.verification_level = VerificationLevel.PROFESSIONAL_REVIEWED
        prop.trust_score = min(100.0, prop.trust_score + 25.0)
    elif payload.evidence_level == VerificationLevel.SOURCE_CHECKED:
        prop.is_verified = True
        prop.verification_level = VerificationLevel.SOURCE_CHECKED
        prop.trust_score = min(100.0, prop.trust_score + 15.0)

    await db.commit()
    await db.refresh(event)
    return event


@router.post("/{property_id}/reviews", response_model=ResidentReviewResponse, status_code=status.HTTP_201_CREATED)
async def submit_resident_review(
    property_id: str,
    payload: ResidentReviewCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Submit authentic resident review (Sach Wala Ghar: water, electricity, sound, parking reality).

    The property must exist, and one reviewer may review a given property only
    once, so the rating feed cannot be spammed by repeated writes."""
    exists = (await db.execute(
        select(Property.id).where(Property.id == property_id)
    )).scalar_one_or_none()
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")

    dup = (await db.execute(
        select(ResidentReview.id).where(
            ResidentReview.property_id == property_id,
            ResidentReview.reviewer_id == current_user.id,
        ).limit(1)
    )).scalar_one_or_none()
    if dup:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="You have already reviewed this property")

    data = payload.model_dump()
    data.pop("property_id", None)
    review = ResidentReview(property_id=property_id, reviewer_id=current_user.id, **data)
    db.add(review)
    await db.commit()
    await db.refresh(review)
    return review


@router.get("/{property_id}/reviews", response_model=List[ResidentReviewPublicItem])
async def list_resident_reviews(
    property_id: str,
    viewer: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
):
    """Get all anonymous and verified resident experiences.

    ``ResidentReviewPublicItem`` carries no ``reviewer_id``: a review submitted as
    anonymous used to publish the writer's user id anyway, which is the opposite of
    what the checkbox promises."""
    await _visible_property_or_404(db, property_id, viewer)
    stmt = select(ResidentReview).where(ResidentReview.property_id == property_id).order_by(ResidentReview.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()
