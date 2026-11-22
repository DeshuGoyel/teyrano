from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.hoa_maintenance import (
    CommunityHOAMaintenanceResponse,
    RecalculateHOAChargesRequest,
    UpdateHOAClearanceStatusRequest,
)
from app.services.hoa_maintenance import (
    get_or_create_hoa_maintenance_account,
    recalculate_hoa_charges,
    update_hoa_clearance_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Multi-Currency HOA Maintenance & Community Sinking Fund Desk (S65)"])


@router.get("/{deal_room_id}/hoa-maintenance", response_model=CommunityHOAMaintenanceResponse)
async def get_hoa_maintenance_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve community service charge and sinking reserve fund account breakdown."""
    return await get_or_create_hoa_maintenance_account(db, deal_room_id, current_user.id)


@router.post("/{deal_room_id}/hoa-maintenance/recalculate", response_model=CommunityHOAMaintenanceResponse)
async def recalculate_hoa_charges_endpoint(
    deal_room_id: str,
    payload: RecalculateHOAChargesRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Recalculate general and sinking fund allocations per square foot."""
    return await recalculate_hoa_charges(db, deal_room_id, current_user.id, payload)


@router.patch("/{deal_room_id}/hoa-maintenance/status", response_model=CommunityHOAMaintenanceResponse)
async def update_hoa_status_endpoint(
    deal_room_id: str,
    payload: UpdateHOAClearanceStatusRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update HOA no-dues clearance status or auto-pay authorization."""
    return await update_hoa_clearance_status(db, deal_room_id, current_user.id, payload)
