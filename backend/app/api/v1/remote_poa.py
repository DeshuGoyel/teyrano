from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.remote_poa import (
    RemotePoAResponse,
    RemotePoAUpdate,
)
from app.services.remote_poa import (
    get_or_create_remote_poa_record,
    update_remote_poa_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Cross-Border Remote PoA & Apostille Desk (S82)"])


@router.get("/{deal_room_id}/remote-poa", response_model=RemotePoAResponse)
async def get_remote_poa_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve remote power of attorney record, digital notary ref, and MoFA electronic attestation."""
    return await get_or_create_remote_poa_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/remote-poa/status", response_model=RemotePoAResponse)
async def update_remote_poa_status_endpoint(
    deal_room_id: str,
    payload: RemotePoAUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update PoA execution status, MEA apostille sticker, or MoFA digital stamp id."""
    return await update_remote_poa_status(db, deal_room_id, current_user.id, payload)
