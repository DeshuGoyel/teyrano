"""API Router for Multi-Currency Escrow Milestone Split & Partner Disbursals (Slice S54)."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.escrow_split import (
    EscrowMilestoneSplitResponse,
    EscrowMilestoneUpdateRequest,
)
from app.services.escrow_split import (
    get_or_create_escrow_split,
    update_escrow_milestone,
)

router = APIRouter(prefix="/deals/rooms", tags=["Escrow Milestone Split"])


@router.get(
    "/{deal_room_id}/escrow-split",
    response_model=EscrowMilestoneSplitResponse,
    summary="Get multi-currency escrow milestone split and partner release status",
)
async def get_escrow_split_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await get_or_create_escrow_split(db, deal_room_id, current_user)


@router.patch(
    "/{deal_room_id}/escrow-split/milestones/{milestone_id}",
    response_model=EscrowMilestoneSplitResponse,
    summary="Update milestone trigger release state with licensed escrow partner",
)
async def update_escrow_milestone_endpoint(
    deal_room_id: str,
    milestone_id: str,
    payload: EscrowMilestoneUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await update_escrow_milestone(
        db, deal_room_id, milestone_id, payload, current_user
    )
