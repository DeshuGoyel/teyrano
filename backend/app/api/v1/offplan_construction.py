from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.offplan_construction import (
    OffPlanConstructionMilestoneResponse,
    OffPlanConstructionMilestoneUpdate,
)
from app.services.offplan_construction import (
    get_or_create_offplan_record,
    update_offplan_record,
)

router = APIRouter(
    prefix="/deals/rooms",
    tags=["Expat Off-Plan Milestone Construction Tracker & Oqood Desk (S67)"],
)


@router.get("/{deal_room_id}/offplan-construction", response_model=OffPlanConstructionMilestoneResponse)
async def get_offplan_construction_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve off-plan construction progress and project escrow account details."""
    return await get_or_create_offplan_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/offplan-construction/status", response_model=OffPlanConstructionMilestoneResponse)
async def update_offplan_construction_status_endpoint(
    deal_room_id: str,
    payload: OffPlanConstructionMilestoneUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update RERA engineering inspection audit and developer milestone disbursement authorization."""
    return await update_offplan_record(db, deal_room_id, current_user.id, payload)
