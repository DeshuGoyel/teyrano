from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.project_liquidation import (
    ProjectLiquidationResponse,
    ProjectLiquidationUpdate,
)
from app.services.project_liquidation import (
    get_or_create_project_liquidation_record,
    update_project_liquidation_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Off-Plan Project Cancellation Liquidation Desk (S78)"])


@router.get("/{deal_room_id}/project-liquidation", response_model=ProjectLiquidationResponse)
async def get_project_liquidation_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve cancelled project liquidation claim record, judicial committee, and dividend status."""
    return await get_or_create_project_liquidation_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/project-liquidation/status", response_model=ProjectLiquidationResponse)
async def update_project_liquidation_status_endpoint(
    deal_room_id: str,
    payload: ProjectLiquidationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update liquidation claim approval, dividend payout percentage, or tribunal order ref."""
    return await update_project_liquidation_status(db, deal_room_id, current_user.id, payload)
