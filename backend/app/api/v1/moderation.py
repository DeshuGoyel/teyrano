"""Listing Trust & Moderation Queue API Router.

Enables buyers to report suspicious listings (incorrect price, fake photos, expired permits).
Anti-griefing contract:
Submitting a report does NEVER automatically hide or suspend a listing.
Reports are routed directly to the private platform admin moderation queue
where an authorized platform admin must review evidence before taking any action.
"""
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.database import get_db
from app.core.rbac import get_current_user, log_audit_event, require_platform_admin
from app.models.models import User
from app.models.property import Listing, Property, ListingReport, ListingStatus

router = APIRouter(prefix="/moderation", tags=["Moderation & Trust"])


class ListingReportCreate(BaseModel):
    listing_id: str
    reason_category: str = Field(..., description="'incorrect_price', 'fake_photos', 'expired_permit', 'unresponsive_seller', 'other'")
    details: str = Field(..., min_length=10, max_length=2000)


class ListingReportReviewUpdate(BaseModel):
    status: str = Field(..., description="'reviewed', 'dismissed', or 'action_taken'")
    admin_notes: Optional[str] = Field(default=None, max_length=2000)
    suspend_listing: bool = Field(default=False, description="If True and action_taken, sets listing status to SUSPENDED")


class ListingReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    listing_id: str
    reporter_id: str
    reason_category: str
    details: str
    status: str
    admin_notes: Optional[str] = None
    created_at: datetime
    resolved_at: Optional[datetime] = None
    listing_title: Optional[str] = None
    property_city: Optional[str] = None
    reporter_email: Optional[str] = None


@router.post("/reports", response_model=ListingReportOut, status_code=status.HTTP_201_CREATED)
async def submit_listing_report(
    payload: ListingReportCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ListingReportOut:
    """Submit a report against a listing. Never auto-hides the listing."""
    stmt = (
        select(Listing, Property)
        .join(Property, Listing.property_id == Property.id)
        .where(Listing.id == payload.listing_id)
    )
    row = (await db.execute(stmt)).first()
    if not row:
        raise HTTPException(status_code=404, detail=f"Listing {payload.listing_id} not found")
    listing, prop = row

    report = ListingReport(
        listing_id=listing.id,
        reporter_id=current_user.id,
        reason_category=payload.reason_category.lower().strip(),
        details=payload.details.strip(),
        status="pending",
    )
    db.add(report)
    await db.commit()
    await db.refresh(report)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="listing_report.submitted",
        entity=f"report:{report.id}",
        metadata_info={
            "listing_id": listing.id,
            "reason_category": report.reason_category,
            "anti_griefing": "listing remained visible (no auto-hide)",
        },
    )

    out = ListingReportOut.model_validate(report)
    out.listing_title = prop.title
    out.property_city = prop.city
    out.reporter_email = current_user.email
    return out


@router.get("/reports", response_model=List[ListingReportOut])
async def list_moderation_reports(
    status_filter: Optional[str] = None,
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
) -> List[ListingReportOut]:
    """Admin-only: list all reported listings queue for human review."""
    stmt = (
        select(ListingReport, Listing, Property, User)
        .join(Listing, ListingReport.listing_id == Listing.id)
        .join(Property, Listing.property_id == Property.id)
        .join(User, ListingReport.reporter_id == User.id)
    )
    if status_filter:
        stmt = stmt.where(ListingReport.status == status_filter.lower())
    stmt = stmt.order_by(ListingReport.created_at.desc())

    rows = (await db.execute(stmt)).all()
    out = []
    for report, listing, prop, user in rows:
        item = ListingReportOut.model_validate(report)
        item.listing_title = prop.title
        item.property_city = prop.city
        item.reporter_email = user.email
        out.append(item)
    return out


@router.patch("/reports/{report_id}", response_model=ListingReportOut)
async def review_moderation_report(
    report_id: str,
    payload: ListingReportReviewUpdate,
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
) -> ListingReportOut:
    """Admin-only: review and resolve a listing report."""
    valid_statuses = {"reviewed", "dismissed", "action_taken"}
    if payload.status.lower() not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status '{payload.status}'")

    stmt = (
        select(ListingReport, Listing, Property, User)
        .join(Listing, ListingReport.listing_id == Listing.id)
        .join(Property, Listing.property_id == Property.id)
        .join(User, ListingReport.reporter_id == User.id)
        .where(ListingReport.id == report_id)
    )
    row = (await db.execute(stmt)).first()
    if not row:
        raise HTTPException(status_code=404, detail="Moderation report not found")
    report, listing, prop, reporter = row

    report.status = payload.status.lower()
    report.admin_notes = payload.admin_notes.strip() if payload.admin_notes else None
    report.resolved_at = datetime.now()

    # Optional explicit admin action on the listing
    if payload.suspend_listing and payload.status == "action_taken":
        listing.status = ListingStatus.SUSPENDED

    await db.commit()
    await db.refresh(report)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="listing_report.reviewed",
        entity=f"report:{report.id}",
        metadata_info={
            "listing_id": listing.id,
            "status": report.status,
            "suspend_listing": payload.suspend_listing,
        },
    )

    out = ListingReportOut.model_validate(report)
    out.listing_title = prop.title
    out.property_city = prop.city
    out.reporter_email = reporter.email
    return out
