"""Property Brief & Shared Deal Assumptions Router.

Enables buyers and sellers/brokers to transparently document deal parameters,
including agreed consideration, target handover date, included inventory/fittings,
maintenance clearance status, and earnest deposit percentage without tamper.
"""
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.database import get_db
from app.core.rbac import get_current_user, get_active_workspace, log_audit_event
from app.models.models import User, Membership
from app.models.property import Listing, PropertyBrief

router = APIRouter(prefix="/property-briefs", tags=["Property Briefs"])


class PropertyBriefCreate(BaseModel):
    listing_id: str
    agreed_price: float = Field(..., gt=0)
    currency: str = Field(default="INR", max_length=10)
    target_handover_date: Optional[str] = Field(default=None, max_length=50)
    earnest_deposit_pct: float = Field(default=10.0, ge=1.0, le=50.0)
    included_inventory: List[str] = Field(default_factory=list)
    maintenance_dues_cleared: bool = False
    buyer_assumptions: Optional[str] = Field(default=None, max_length=5000)
    seller_notes: Optional[str] = Field(default=None, max_length=5000)
    status: str = Field(default="draft", max_length=50)


class PropertyBriefUpdate(BaseModel):
    agreed_price: Optional[float] = Field(default=None, gt=0)
    currency: Optional[str] = Field(default=None, max_length=10)
    target_handover_date: Optional[str] = Field(default=None, max_length=50)
    earnest_deposit_pct: Optional[float] = Field(default=None, ge=1.0, le=50.0)
    included_inventory: Optional[List[str]] = None
    maintenance_dues_cleared: Optional[bool] = None
    buyer_assumptions: Optional[str] = None
    seller_notes: Optional[str] = None
    status: Optional[str] = None


class PropertyBriefOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    workspace_id: str
    listing_id: str
    created_by_user_id: str
    agreed_price: float
    currency: str
    target_handover_date: Optional[str] = None
    earnest_deposit_pct: float
    included_inventory: List[str]
    maintenance_dues_cleared: bool
    buyer_assumptions: Optional[str] = None
    seller_notes: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime


@router.post("", response_model=PropertyBriefOut, status_code=status.HTTP_201_CREATED)
async def create_property_brief(
    payload: PropertyBriefCreate,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> PropertyBriefOut:
    """Create a new Property Brief & Shared Assumptions record."""
    # Verify listing exists
    stmt_listing = select(Listing).where(Listing.id == payload.listing_id)
    listing = (await db.execute(stmt_listing)).scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=404, detail=f"Listing {payload.listing_id} not found")

    brief = PropertyBrief(
        workspace_id=membership.workspace_id,
        listing_id=payload.listing_id,
        created_by_user_id=current_user.id,
        agreed_price=payload.agreed_price,
        currency=payload.currency.upper(),
        target_handover_date=payload.target_handover_date,
        earnest_deposit_pct=payload.earnest_deposit_pct,
        included_inventory=payload.included_inventory,
        maintenance_dues_cleared=payload.maintenance_dues_cleared,
        buyer_assumptions=payload.buyer_assumptions,
        seller_notes=payload.seller_notes,
        status=payload.status,
    )
    db.add(brief)
    await db.commit()
    await db.refresh(brief)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="property_brief.created",
        entity=f"brief:{brief.id}",
        metadata_info={"workspace_id": membership.workspace_id, "listing_id": payload.listing_id},
    )

    return PropertyBriefOut.model_validate(brief)


@router.get("/listing/{listing_id}", response_model=List[PropertyBriefOut])
async def get_briefs_by_listing(
    listing_id: str,
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> List[PropertyBriefOut]:
    """Retrieve all brief records associated with a specific listing."""
    stmt = (
        select(PropertyBrief)
        .where(
            PropertyBrief.listing_id == listing_id,
            PropertyBrief.workspace_id == membership.workspace_id,
        )
        .order_by(PropertyBrief.created_at.desc())
    )
    rows = (await db.execute(stmt)).scalars().all()
    return [PropertyBriefOut.model_validate(r) for r in rows]


@router.get("/{brief_id}", response_model=PropertyBriefOut)
async def get_property_brief(
    brief_id: str,
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> PropertyBriefOut:
    """Retrieve a single property brief by ID."""
    stmt = select(PropertyBrief).where(
        PropertyBrief.id == brief_id,
        PropertyBrief.workspace_id == membership.workspace_id,
    )
    brief = (await db.execute(stmt)).scalar_one_or_none()
    if not brief:
        raise HTTPException(status_code=404, detail="Property brief not found")
    return PropertyBriefOut.model_validate(brief)


@router.put("/{brief_id}", response_model=PropertyBriefOut)
async def update_property_brief(
    brief_id: str,
    payload: PropertyBriefUpdate,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> PropertyBriefOut:
    """Update deal parameters on an existing property brief."""
    stmt = select(PropertyBrief).where(
        PropertyBrief.id == brief_id,
        PropertyBrief.workspace_id == membership.workspace_id,
    )
    brief = (await db.execute(stmt)).scalar_one_or_none()
    if not brief:
        raise HTTPException(status_code=404, detail="Property brief not found")

    if payload.agreed_price is not None:
        brief.agreed_price = payload.agreed_price
    if payload.currency is not None:
        brief.currency = payload.currency.upper()
    if payload.target_handover_date is not None:
        brief.target_handover_date = payload.target_handover_date
    if payload.earnest_deposit_pct is not None:
        brief.earnest_deposit_pct = payload.earnest_deposit_pct
    if payload.included_inventory is not None:
        brief.included_inventory = payload.included_inventory
    if payload.maintenance_dues_cleared is not None:
        brief.maintenance_dues_cleared = payload.maintenance_dues_cleared
    if payload.buyer_assumptions is not None:
        brief.buyer_assumptions = payload.buyer_assumptions
    if payload.seller_notes is not None:
        brief.seller_notes = payload.seller_notes
    if payload.status is not None:
        brief.status = payload.status

    await db.commit()
    await db.refresh(brief)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="property_brief.updated",
        entity=f"brief:{brief.id}",
        metadata_info={"workspace_id": membership.workspace_id, "status": brief.status},
    )

    return PropertyBriefOut.model_validate(brief)
