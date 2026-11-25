from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.dual_citizen_probate import (
    DualCitizenProbateResponse,
    DualCitizenProbateUpdate,
)
from app.services.dual_citizen_probate import (
    get_or_create_dual_citizen_probate_record,
    update_dual_citizen_probate_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Dual-Citizen Estate Stamp Duty & Cross-Border Succession Probate Fast-Track Desk (S86)"])


@router.get("/{deal_room_id}/dual-citizen-probate", response_model=DualCitizenProbateResponse)
async def get_dual_citizen_probate_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve dual-citizen estate stamp duty assessment and cross-border succession probate status."""
    return await get_or_create_dual_citizen_probate_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/dual-citizen-probate/status", response_model=DualCitizenProbateResponse)
async def update_dual_citizen_probate_status_endpoint(
    deal_room_id: str,
    payload: DualCitizenProbateUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update cross-border probate status, letters of administration, or stamp duty clearance."""
    return await update_dual_citizen_probate_status(db, deal_room_id, current_user.id, payload)
