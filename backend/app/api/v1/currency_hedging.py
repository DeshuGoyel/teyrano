"""API Router for Cross-Border Currency Hedging & Forward Rate Lock Advisory Desk (Slice S58)."""
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.currency_hedging import (
    CurrencyForwardRateLockResponse,
    CreateForwardRateLockRequest,
    UpdateForwardRateLockRequest,
)
from app.services import currency_hedging as hedging_service

router = APIRouter(prefix="/deals/rooms", tags=["Currency Hedging & Forward Rate Lock"])


@router.get(
    "/{deal_room_id}/currency-hedging",
    response_model=CurrencyForwardRateLockResponse,
    status_code=status.HTTP_200_OK,
)
async def get_currency_hedging_record(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve or initialize indicative forward rate lock record."""
    return await hedging_service.get_or_create_forward_rate_lock(
        db=db, deal_room_id=deal_room_id, current_user=current_user
    )


@router.post(
    "/{deal_room_id}/currency-hedging/quote",
    response_model=CurrencyForwardRateLockResponse,
    status_code=status.HTTP_200_OK,
)
async def calculate_currency_hedge_quote(
    deal_room_id: str,
    payload: CreateForwardRateLockRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Simulate forward FX curve quotes across custom tenors (30d/60d/90d/180d)."""
    return await hedging_service.create_or_recalculate_quote(
        db=db, deal_room_id=deal_room_id, payload=payload, current_user=current_user
    )


@router.patch(
    "/{deal_room_id}/currency-hedging/lock",
    response_model=CurrencyForwardRateLockResponse,
    status_code=status.HTTP_200_OK,
)
async def update_currency_forward_lock(
    deal_room_id: str,
    payload: UpdateForwardRateLockRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Lock indicative forward rate with authorized AD-Cat-I banking partner."""
    return await hedging_service.update_forward_rate_lock_status(
        db=db, deal_room_id=deal_room_id, payload=payload, current_user=current_user
    )
