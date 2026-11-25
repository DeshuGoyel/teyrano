from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.delayed_handover_compensation import (
    DelayedHandoverCompensationResponse,
    DelayedHandoverCompensationUpdate,
)
from app.services.delayed_handover_compensation import (
    get_or_create_delayed_handover_compensation_record,
    update_delayed_handover_compensation_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Off-Plan Developer Delayed Handover Statutory Compensation & Liquidated Damages Escrow Desk (S87)"])


@router.get("/{deal_room_id}/delayed-handover-compensation", response_model=DelayedHandoverCompensationResponse)
async def get_delayed_handover_compensation_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve off-plan delayed completion statutory compensation claim and escrow offset status."""
    return await get_or_create_delayed_handover_compensation_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/delayed-handover-compensation/status", response_model=DelayedHandoverCompensationResponse)
async def update_delayed_handover_compensation_status_endpoint(
    deal_room_id: str,
    payload: DelayedHandoverCompensationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update statutory penal interest, developer settlement acknowledgment, or compensation escrow disbursement."""
    return await update_delayed_handover_compensation_status(db, deal_room_id, current_user.id, payload)
