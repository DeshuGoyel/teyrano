from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.poa_revocation import (
    PoaRevocationResponse,
    PoaRevocationUpdate,
)
from app.services.poa_revocation import (
    get_or_create_poa_revocation_record,
    update_poa_revocation_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Overseas Power of Attorney Revocation & Registry Cancellation Desk (S75)"])


@router.get("/{deal_room_id}/poa-revocation", response_model=PoaRevocationResponse)
async def get_poa_revocation_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve overseas PoA revocation deed and land registry cancellation status."""
    return await get_or_create_poa_revocation_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/poa-revocation/status", response_model=PoaRevocationResponse)
async def update_poa_revocation_status_endpoint(
    deal_room_id: str,
    payload: PoaRevocationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update notary revocation ref, MOFA cancellation number, or registry notice status."""
    return await update_poa_revocation_status(db, deal_room_id, current_user.id, payload)
