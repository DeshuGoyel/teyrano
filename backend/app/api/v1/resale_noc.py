from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.resale_noc import (
    ResaleNocResponse,
    ResaleNocUpdate,
)
from app.services.resale_noc import (
    get_or_create_resale_noc_record,
    update_resale_noc_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Secondary Market Property Resale NOC & Clearance Desk (S71)"])


@router.get("/{deal_room_id}/resale-noc", response_model=ResaleNocResponse)
async def get_resale_noc_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve developer resale NOC record, service charge dues, and transfer appointment."""
    return await get_or_create_resale_noc_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/resale-noc/status", response_model=ResaleNocResponse)
async def update_resale_noc_status_endpoint(
    deal_room_id: str,
    payload: ResaleNocUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update NOC application number, service charges clearance, or transfer trustee date."""
    return await update_resale_noc_status(db, deal_room_id, current_user.id, payload)
