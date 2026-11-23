from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.cross_border_poa import (
    CrossBorderPoAResponse,
    CrossBorderPoAUpdate,
)
from app.services.cross_border_poa import (
    get_or_create_poa_record,
    update_poa_record,
)

router = APIRouter(prefix="/deals/rooms", tags=["Cross-Border Power of Attorney (PoA) Desk (S66)"])


@router.get("/{deal_room_id}/cross-border-poa", response_model=CrossBorderPoAResponse)
async def get_cross_border_poa_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve cross-border PoA record and embassy attestation status."""
    return await get_or_create_poa_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/cross-border-poa/status", response_model=CrossBorderPoAResponse)
async def update_cross_border_poa_status_endpoint(
    deal_room_id: str,
    payload: CrossBorderPoAUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update PoA notary, Apostille, or MOFA attestation milestones."""
    return await update_poa_record(db, deal_room_id, current_user.id, payload)
