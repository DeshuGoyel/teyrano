from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.escrow_fx_spot_fixing import (
    EscrowFxSpotFixingResponse,
    EscrowFxSpotFixingUpdate,
)
from app.services.escrow_fx_spot_fixing import (
    get_or_create_escrow_fx_spot_fixing_record,
    update_escrow_fx_spot_fixing_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["High-Value International Escrow FX Multi-Currency Spot Fixing & Hedging Desk (S91)"])


@router.get("/{deal_room_id}/escrow-fx-spot-fixing", response_model=EscrowFxSpotFixingResponse)
async def get_escrow_fx_spot_fixing_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve international escrow FX spot fixing quote, variance buffer, and SWIFT MT103 settlement status."""
    return await get_or_create_escrow_fx_spot_fixing_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/escrow-fx-spot-fixing/status", response_model=EscrowFxSpotFixingResponse)
async def update_escrow_fx_spot_fixing_status_endpoint(
    deal_room_id: str,
    payload: EscrowFxSpotFixingUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update FX spot rate lock, deal ticket reference, or SWIFT MT103 settlement confirmation."""
    return await update_escrow_fx_spot_fixing_status(db, deal_room_id, current_user.id, payload)
