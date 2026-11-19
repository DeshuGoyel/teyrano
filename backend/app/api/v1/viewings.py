"""Human-Gated Viewing Workflow API Router.

Implements an honest, non-intrusive viewing request flow:
Buyer submits preferred viewing slots (in-person or virtual video walk-through).
The assigned agent or seller host receives it in their CRM queue and must explicitly
accept, reschedule, or decline with a reason.
Zero automatic calendar bookings, zero unprompted spam messaging.
"""
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.rbac import get_current_user, get_active_workspace, log_audit_event
from app.models.models import User, Membership
from app.models.property import Listing, Property, ViewingRequest

router = APIRouter(prefix="/viewings", tags=["Viewing Requests"])


class ViewingRequestCreate(BaseModel):
    listing_id: str
    viewing_type: str = Field(default="in_person", description="'in_person' or 'virtual'")
    preferred_slot_1: str = Field(..., min_length=4, max_length=100)
    preferred_slot_2: Optional[str] = Field(default=None, max_length=100)
    buyer_notes: Optional[str] = Field(default=None, max_length=1000)


class ViewingStatusUpdate(BaseModel):
    status: str = Field(..., description="'accepted', 'rescheduled', or 'declined'")
    confirmed_slot: Optional[str] = Field(default=None, max_length=100)
    host_response_notes: Optional[str] = Field(default=None, max_length=1000)


class ViewingRequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    workspace_id: str
    listing_id: str
    buyer_id: str
    host_user_id: Optional[str] = None
    viewing_type: str
    preferred_slot_1: str
    preferred_slot_2: Optional[str] = None
    buyer_notes: Optional[str] = None
    status: str
    confirmed_slot: Optional[str] = None
    host_response_notes: Optional[str] = None
    listing_title: Optional[str] = None
    property_city: Optional[str] = None
    created_at: datetime
    updated_at: datetime


@router.post("", response_model=ViewingRequestOut, status_code=status.HTTP_201_CREATED)
async def create_viewing_request(
    payload: ViewingRequestCreate,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> ViewingRequestOut:
    """Buyer submits a viewing request with 1 or 2 preferred slots."""
    stmt = (
        select(Listing, Property)
        .join(Property, Listing.property_id == Property.id)
        .where(Listing.id == payload.listing_id)
    )
    res = (await db.execute(stmt)).first()
    if not res:
        raise HTTPException(status_code=404, detail=f"Listing {payload.listing_id} not found")
    listing, prop = res

    # Assign host: listing agent if present, otherwise seller
    host_id = listing.agent_id or listing.seller_id

    req = ViewingRequest(
        workspace_id=membership.workspace_id,
        listing_id=listing.id,
        buyer_id=current_user.id,
        host_user_id=host_id,
        viewing_type=payload.viewing_type.lower(),
        preferred_slot_1=payload.preferred_slot_1.strip(),
        preferred_slot_2=payload.preferred_slot_2.strip() if payload.preferred_slot_2 else None,
        buyer_notes=payload.buyer_notes.strip() if payload.buyer_notes else None,
        status="pending",
    )
    db.add(req)
    await db.commit()
    await db.refresh(req)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="viewing_request.created",
        entity=f"viewing:{req.id}",
        metadata_info={
            "workspace_id": membership.workspace_id,
            "listing_id": listing.id,
            "viewing_type": req.viewing_type,
            "status": "pending",
        },
    )

    out = ViewingRequestOut.model_validate(req)
    out.listing_title = prop.title
    out.property_city = prop.city
    return out


@router.get("", response_model=List[ViewingRequestOut])
async def list_viewing_requests(
    role_view: Optional[str] = None,  # 'inbound' for host, 'outbound' for buyer
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> List[ViewingRequestOut]:
    """List viewing requests for the current user.
    If role_view == 'inbound' (or user is agent/seller), lists inbound viewing requests for their listings.
    Otherwise, lists requests created by the buyer."""
    stmt = (
        select(ViewingRequest, Listing, Property)
        .join(Listing, ViewingRequest.listing_id == Listing.id)
        .join(Property, Listing.property_id == Property.id)
    )

    if role_view == "inbound":
        stmt = stmt.where(
            (ViewingRequest.host_user_id == current_user.id)
            | (Listing.agent_id == current_user.id)
            | (Listing.seller_id == current_user.id)
        )
    elif role_view == "outbound":
        stmt = stmt.where(ViewingRequest.buyer_id == current_user.id)
    else:
        # Default: show any viewing where user is buyer OR host
        stmt = stmt.where(
            (ViewingRequest.buyer_id == current_user.id)
            | (ViewingRequest.host_user_id == current_user.id)
            | (Listing.agent_id == current_user.id)
            | (Listing.seller_id == current_user.id)
        )

    stmt = stmt.order_by(ViewingRequest.created_at.desc())
    rows = (await db.execute(stmt)).all()

    out = []
    for req, listing, prop in rows:
        item = ViewingRequestOut.model_validate(req)
        item.listing_title = prop.title
        item.property_city = prop.city
        out.append(item)
    return out


@router.patch("/{viewing_id}/status", response_model=ViewingRequestOut)
async def update_viewing_status(
    viewing_id: str,
    payload: ViewingStatusUpdate,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> ViewingRequestOut:
    """Agent or Host accepts, reschedules, or declines a viewing request."""
    valid_statuses = {"accepted", "rescheduled", "declined"}
    new_status = payload.status.lower().strip()
    if new_status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{payload.status}'. Must be one of {valid_statuses}",
        )

    stmt = (
        select(ViewingRequest, Listing, Property)
        .join(Listing, ViewingRequest.listing_id == Listing.id)
        .join(Property, Listing.property_id == Property.id)
        .where(ViewingRequest.id == viewing_id)
    )
    row = (await db.execute(stmt)).first()
    if not row:
        raise HTTPException(status_code=404, detail="Viewing request not found")
    req, listing, prop = row

    # Authorization: user must be the host, listing agent, listing seller, or admin
    is_host = (
        req.host_user_id == current_user.id
        or listing.agent_id == current_user.id
        or listing.seller_id == current_user.id
        or current_user.is_admin
    )
    if not is_host and req.buyer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this viewing request")

    req.status = new_status
    if payload.confirmed_slot:
        req.confirmed_slot = payload.confirmed_slot.strip()
    elif new_status == "accepted" and not req.confirmed_slot:
        req.confirmed_slot = req.preferred_slot_1

    if payload.host_response_notes:
        req.host_response_notes = payload.host_response_notes.strip()

    await db.commit()
    await db.refresh(req)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="viewing_request.status_updated",
        entity=f"viewing:{req.id}",
        metadata_info={
            "workspace_id": membership.workspace_id,
            "new_status": new_status,
            "confirmed_slot": req.confirmed_slot,
        },
    )

    out = ViewingRequestOut.model_validate(req)
    out.listing_title = prop.title
    out.property_city = prop.city
    return out
