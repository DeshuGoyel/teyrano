"""Buyer-side construction-linked payment plans.

A plan belongs to the workspace that created it and every read is scoped to
that workspace (default-deny: a stranger gets 404). Milestones are the buyer's
own schedule, never a payment instruction - Teyrano never holds customer funds.
"""
from datetime import datetime, timezone
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.rbac import get_current_user, get_active_workspace, log_audit_event
from app.models.models import User, Membership
from app.models.property import Listing
from app.models.payment_plan import PaymentPlan, PaymentPlanMilestone

router = APIRouter(prefix="/payment-plans", tags=["Payment Plans"])


class MilestoneIn(BaseModel):
    label: str = Field(..., min_length=1, max_length=200)
    percentage: Decimal = Field(..., ge=0, le=100)
    due_date: Optional[datetime] = None


class PaymentPlanCreate(BaseModel):
    listing_id: str = Field(..., min_length=1, max_length=36)
    total_price: Decimal = Field(..., gt=0)
    currency: str = Field(default="INR", max_length=10)
    status: str = Field(default="draft", max_length=20)
    milestones: List[MilestoneIn] = Field(..., min_length=1)


class MilestonePatch(BaseModel):
    paid: bool
    version_guard: int = Field(..., ge=0)


class MilestoneOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    sequence: int
    label: str
    percentage: Decimal
    due_date: Optional[datetime] = None
    paid: bool
    paid_at: Optional[datetime] = None


class PaymentPlanOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    listing_id: str
    created_by_user_id: str
    workspace_id: str
    total_price: Decimal
    currency: str
    status: str
    created_at: datetime
    updated_at: datetime
    milestones: List[MilestoneOut] = []


def _check_status(value: str) -> str:
    if value not in ("draft", "active", "completed", "cancelled"):
        raise HTTPException(status_code=422, detail="status must be draft, active, completed or cancelled")
    return value


async def _own_plan(db: AsyncSession, plan_id: str, membership: Membership) -> PaymentPlan:
    plan = (await db.execute(select(PaymentPlan).options(selectinload(PaymentPlan.milestones)).where(
        PaymentPlan.id == plan_id,
        PaymentPlan.workspace_id == membership.workspace_id,
    ))).scalar_one_or_none()
    if not plan:
        raise HTTPException(status_code=404, detail="Payment plan not found")
    return plan


@router.post("", response_model=PaymentPlanOut, status_code=status.HTTP_201_CREATED)
async def create_payment_plan(
    payload: PaymentPlanCreate,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> PaymentPlanOut:
    _check_status(payload.status)
    if abs(sum(m.percentage for m in payload.milestones) - 100) > Decimal("0.01"):
        raise HTTPException(status_code=422, detail="Milestone percentages must sum to 100")

    listing = (await db.execute(select(Listing).where(Listing.id == payload.listing_id))).scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=404, detail=f"Listing {payload.listing_id} not found")

    plan = PaymentPlan(
        listing_id=payload.listing_id,
        created_by_user_id=current_user.id,
        workspace_id=membership.workspace_id,
        total_price=payload.total_price,
        currency=payload.currency.upper(),
        status=payload.status,
    )
    db.add(plan)
    await db.flush()
    for index, milestone in enumerate(payload.milestones, start=1):
        db.add(PaymentPlanMilestone(
            plan_id=plan.id,
            sequence=index,
            label=milestone.label,
            percentage=milestone.percentage,
            due_date=milestone.due_date,
        ))
    await db.commit()
    plan = (await db.execute(
        select(PaymentPlan).options(selectinload(PaymentPlan.milestones)).where(PaymentPlan.id == plan.id)
    )).scalar_one()

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="payment_plan.created",
        entity=f"payment_plan:{plan.id}",
        metadata_info={"workspace_id": membership.workspace_id, "listing_id": payload.listing_id},
    )
    return PaymentPlanOut.model_validate(plan)


@router.get("", response_model=List[PaymentPlanOut])
async def list_payment_plans(
    listing_id: Optional[str] = None,
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> List[PaymentPlanOut]:
    stmt = select(PaymentPlan).options(selectinload(PaymentPlan.milestones)).where(PaymentPlan.workspace_id == membership.workspace_id)
    if listing_id:
        stmt = stmt.where(PaymentPlan.listing_id == listing_id)
    rows = (await db.execute(stmt.order_by(PaymentPlan.created_at.desc()))).scalars().all()
    return [PaymentPlanOut.model_validate(r) for r in rows]


@router.get("/{plan_id}", response_model=PaymentPlanOut)
async def get_payment_plan(
    plan_id: str,
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> PaymentPlanOut:
    return PaymentPlanOut.model_validate(await _own_plan(db, plan_id, membership))


@router.patch("/{plan_id}/milestones/{milestone_id}", response_model=PaymentPlanOut)
async def mark_milestone_paid(
    plan_id: str,
    milestone_id: str,
    payload: MilestonePatch,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> PaymentPlanOut:
    """Mark one milestone paid or unpaid. A ledger of intent, not a payment."""
    plan = await _own_plan(db, plan_id, membership)
    milestone = next((m for m in plan.milestones if m.id == milestone_id), None)
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")

    guard = len([m for m in plan.milestones if m.paid])
    if payload.version_guard != guard:
        raise HTTPException(status_code=409, detail="Milestone list changed; reload and retry")
    if milestone.paid == int(payload.paid):
        raise HTTPException(status_code=409, detail="Milestone already in that state")

    milestone.paid = int(payload.paid)
    milestone.paid_at = datetime.now(timezone.utc) if payload.paid else None
    await db.commit()
    plan = (await db.execute(
        select(PaymentPlan).options(selectinload(PaymentPlan.milestones)).where(PaymentPlan.id == plan.id)
    )).scalar_one()

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="payment_plan.milestone_updated",
        entity=f"payment_plan:{plan.id}",
        metadata_info={"milestone_id": milestone.id, "paid": payload.paid},
    )
    return PaymentPlanOut.model_validate(plan)
