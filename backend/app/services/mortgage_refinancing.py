"""Cross-border mortgage refinancing / equity-release desk service (S70)."""
from datetime import datetime
from decimal import Decimal
from typing import Optional, Tuple

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.core.rbac import log_audit_event
from app.models.deal import DealRoom
from app.models.models import User
from app.models.mortgage_refinancing import MortgageRefinancingRecord
from app.schemas.mortgage_refinancing import UpdateMortgageRefinancingRequest
from app.services.possession_handover import verify_deal_room_party

VALID_STATUSES = {
    "not_started",
    "exploring",
    "offer_received",
    "in_progress",
    "completed",
    "abandoned",
}


def compute_equity_release(record: MortgageRefinancingRecord) -> Optional[Decimal]:
    """valuation x LTV - loan balance, floored at 0. None when inputs are missing."""
    if (
        record.current_property_valuation is None
        or record.maximum_ltv_pct is None
        or record.existing_loan_balance is None
    ):
        return None
    max_loan = (Decimal(record.current_property_valuation) * Decimal(record.maximum_ltv_pct)) / Decimal(100)
    release = max_loan - Decimal(record.existing_loan_balance)
    return release if release > 0 else Decimal("0")


async def get_or_create_refinance(
    deal_room_id: str, current_user: User, db: AsyncSession
) -> MortgageRefinancingRecord:
    await verify_deal_room_party(deal_room_id, current_user, db)
    res = await db.execute(
        select(MortgageRefinancingRecord).where(
            MortgageRefinancingRecord.deal_room_id == deal_room_id
        )
    )
    record = res.scalar_one_or_none()
    if not record:
        record = MortgageRefinancingRecord(deal_room_id=deal_room_id)
        db.add(record)
        await db.commit()
        await db.refresh(record)
        await log_audit_event(
            db=db,
            user_id=current_user.id,
            action="mortgage_refinancing.initialized",
            entity="mortgage_refinancing_record",
        )
    return record


async def update_refinance(
    deal_room_id: str,
    payload: UpdateMortgageRefinancingRequest,
    current_user: User,
    db: AsyncSession,
) -> Tuple[MortgageRefinancingRecord, str]:
    deal_room, _role = await verify_deal_room_party(deal_room_id, current_user, db)
    res = await db.execute(
        select(MortgageRefinancingRecord).where(
            MortgageRefinancingRecord.deal_room_id == deal_room_id
        )
    )
    record = res.scalar_one_or_none()
    if not record:
        record = MortgageRefinancingRecord(deal_room_id=deal_room_id)
        db.add(record)

    changes = payload.model_dump(exclude_unset=True, exclude_none=True)
    if "refinance_status" in changes and changes["refinance_status"] not in VALID_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid refinance_status."
        )

    for field, value in changes.items():
        setattr(record, field, value)
    record.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="mortgage_refinancing.updated",
        entity="mortgage_refinancing_record",
        metadata_info={"deal_room_id": deal_room.id, "fields": sorted(changes.keys())},
    )
    return record, _role
