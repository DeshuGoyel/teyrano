"""Saved homes / buyer wishlist router (S07).

Provides endpoints to bookmark listings, view saved homes with enriched check and
price details, update private notes, and remove saved listings. All operations are
scoped to the caller's active workspace and authenticated identity.
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.database import get_db
from app.core.rbac import get_current_user, get_active_workspace, log_audit_event
from app.models.models import User, Membership
from app.models.property import Listing, Property, SavedListing
from app.models.verification import VerificationRecord
from app.schemas.saved_listing import (
    SavedListingCreate,
    SavedListingUpdateNotes,
    SavedListingStatus,
    SavedListingItem,
)

router = APIRouter(prefix="/saved-homes", tags=["Saved Homes"])


def _to_saved_item(
    saved: SavedListing,
    listing: Listing,
    prop: Property,
    record: Optional[VerificationRecord],
) -> SavedListingItem:
    checks = record.checks if record and record.checks else {}
    passed = sum(1 for c in checks.values() if isinstance(c, dict) and c.get("passed"))
    filed = sum(1 for c in checks.values() if isinstance(c, dict) and c.get("filed", True))
    return SavedListingItem(
        id=saved.id,
        listing_id=listing.id,
        property_id=prop.id,
        title=prop.title,
        city=prop.city,
        country_code=prop.country_code,
        asking_price=listing.asking_price,
        currency=listing.currency,
        property_type=prop.property_type.value if hasattr(prop.property_type, "value") else str(prop.property_type),
        bedrooms=prop.bedrooms,
        bathrooms=prop.bathrooms,
        carpet_area_sqft=prop.carpet_area_sqft,
        status=listing.status.value if hasattr(listing.status, "value") else str(listing.status),
        notes=saved.notes,
        checks_passed=passed,
        checks_filed=filed,
        checks_total=7,
        listed_on=listing.created_at.strftime("%Y-%m-%d") if listing.created_at else None,
        saved_at=saved.created_at,
    )


@router.get("", response_model=List[SavedListingItem])
async def list_saved_homes(
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> List[SavedListingItem]:
    """List all saved listings for the authenticated user within their active workspace."""
    stmt = (
        select(SavedListing, Listing, Property, VerificationRecord)
        .join(Listing, SavedListing.listing_id == Listing.id)
        .join(Property, Listing.property_id == Property.id)
        .outerjoin(VerificationRecord, Property.id == VerificationRecord.property_id)
        .where(
            SavedListing.workspace_id == membership.workspace_id,
            SavedListing.user_id == current_user.id,
        )
        .order_by(SavedListing.created_at.desc())
    )
    rows = (await db.execute(stmt)).all()
    return [_to_saved_item(s, l, p, r) for s, l, p, r in rows]


@router.get("/{listing_id}/status", response_model=SavedListingStatus)
async def get_saved_status(
    listing_id: str,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> SavedListingStatus:
    """Check if a specific listing is bookmarked by the user."""
    stmt = select(SavedListing).where(
        SavedListing.workspace_id == membership.workspace_id,
        SavedListing.user_id == current_user.id,
        SavedListing.listing_id == listing_id,
    )
    saved = (await db.execute(stmt)).scalar_one_or_none()
    if not saved:
        return SavedListingStatus(is_saved=False)
    return SavedListingStatus(is_saved=True, saved_at=saved.created_at, notes=saved.notes)


@router.post("/{listing_id}", response_model=SavedListingItem, status_code=status.HTTP_201_CREATED)
async def save_listing(
    listing_id: str,
    payload: Optional[SavedListingCreate] = None,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> SavedListingItem:
    """Bookmark a listing. Idempotent: returns existing row if already saved."""
    # Verify listing exists
    stmt_listing = (
        select(Listing, Property, VerificationRecord)
        .join(Property, Listing.property_id == Property.id)
        .outerjoin(VerificationRecord, Property.id == VerificationRecord.property_id)
        .where(Listing.id == listing_id)
    )
    listing_row = (await db.execute(stmt_listing)).first()
    if not listing_row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Listing {listing_id} not found",
        )
    listing, prop, record = listing_row

    # Check if already saved
    stmt_saved = select(SavedListing).where(
        SavedListing.workspace_id == membership.workspace_id,
        SavedListing.user_id == current_user.id,
        SavedListing.listing_id == listing_id,
    )
    existing = (await db.execute(stmt_saved)).scalar_one_or_none()

    notes = payload.notes if payload else None
    if existing:
        if notes is not None and notes != existing.notes:
            existing.notes = notes
            await db.commit()
            await db.refresh(existing)
        return _to_saved_item(existing, listing, prop, record)

    saved = SavedListing(
        workspace_id=membership.workspace_id,
        user_id=current_user.id,
        listing_id=listing_id,
        notes=notes,
    )
    db.add(saved)
    await db.commit()
    await db.refresh(saved)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="saved_home.created",
        entity=f"listing:{listing_id}",
        metadata_info={"workspace_id": membership.workspace_id, "listing_id": listing_id},
    )

    return _to_saved_item(saved, listing, prop, record)


@router.patch("/{listing_id}/notes", response_model=SavedListingItem)
async def update_saved_notes(
    listing_id: str,
    payload: SavedListingUpdateNotes,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> SavedListingItem:
    """Update private notes on a bookmarked listing."""
    stmt = (
        select(SavedListing, Listing, Property, VerificationRecord)
        .join(Listing, SavedListing.listing_id == Listing.id)
        .join(Property, Listing.property_id == Property.id)
        .outerjoin(VerificationRecord, Property.id == VerificationRecord.property_id)
        .where(
            SavedListing.workspace_id == membership.workspace_id,
            SavedListing.user_id == current_user.id,
            SavedListing.listing_id == listing_id,
        )
    )
    row = (await db.execute(stmt)).first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Saved listing {listing_id} not found in this workspace",
        )
    saved, listing, prop, record = row
    saved.notes = payload.notes
    await db.commit()
    await db.refresh(saved)

    return _to_saved_item(saved, listing, prop, record)


@router.delete("/{listing_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unsave_listing(
    listing_id: str,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> None:
    """Remove a listing from saved homes."""
    stmt = select(SavedListing).where(
        SavedListing.workspace_id == membership.workspace_id,
        SavedListing.user_id == current_user.id,
        SavedListing.listing_id == listing_id,
    )
    saved = (await db.execute(stmt)).scalar_one_or_none()
    if not saved:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Saved listing {listing_id} not found",
        )

    await db.delete(saved)
    await db.commit()

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="saved_home.deleted",
        entity=f"listing:{listing_id}",
        metadata_info={"workspace_id": membership.workspace_id, "listing_id": listing_id},
    )
