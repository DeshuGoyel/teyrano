from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.refinance_repatriation import (
    RefinanceRepatriationResponse,
    RefinanceRepatriationUpdate,
)
from app.services.refinance_repatriation import (
    get_or_create_refinance_repatriation_record,
    update_refinance_repatriation_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["NRI Refinance Repatriation Clearance Desk (S77)"])


@router.get("/{deal_room_id}/refinance-repatriation", response_model=RefinanceRepatriationResponse)
async def get_refinance_repatriation_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve capital repatriation clearance record, RBI LRS ref, and FEMA 15CB certification."""
    return await get_or_create_refinance_repatriation_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/refinance-repatriation/status", response_model=RefinanceRepatriationResponse)
async def update_refinance_repatriation_status_endpoint(
    deal_room_id: str,
    payload: RefinanceRepatriationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update remittance status, central bank approval number, or tax withholding amount."""
    return await update_refinance_repatriation_status(db, deal_room_id, current_user.id, payload)
