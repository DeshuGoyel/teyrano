from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.leasehold_conversion import (
    LeaseholdConversionResponse,
    LeaseholdConversionUpdate,
)
from app.services.leasehold_conversion import (
    get_or_create_leasehold_conversion_record,
    update_leasehold_conversion_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Leasehold-to-Freehold Enfranchisement Desk (S80)"])


@router.get("/{deal_room_id}/leasehold-conversion", response_model=LeaseholdConversionResponse)
async def get_leasehold_conversion_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve leasehold-to-freehold enfranchisement conversion record and statutory land premium."""
    return await get_or_create_leasehold_conversion_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/leasehold-conversion/status", response_model=LeaseholdConversionResponse)
async def update_leasehold_conversion_status_endpoint(
    deal_room_id: str,
    payload: LeaseholdConversionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update enfranchisement status, surcharge payment, or freehold title deed registration number."""
    return await update_leasehold_conversion_status(db, deal_room_id, current_user.id, payload)
