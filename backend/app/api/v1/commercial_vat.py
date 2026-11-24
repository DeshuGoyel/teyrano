from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.commercial_vat import (
    CommercialVatResponse,
    CommercialVatUpdate,
)
from app.services.commercial_vat import (
    get_or_create_commercial_vat_record,
    update_commercial_vat_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Commercial Property VAT & Reverse Charge Desk (S79)"])


@router.get("/{deal_room_id}/commercial-vat", response_model=CommercialVatResponse)
async def get_commercial_vat_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve commercial property VAT assessment, TRN numbers, and statutory VAT breakdown."""
    return await get_or_create_commercial_vat_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/commercial-vat/status", response_model=CommercialVatResponse)
async def update_commercial_vat_status_endpoint(
    deal_room_id: str,
    payload: CommercialVatUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update commercial VAT status, reverse charge declaration, or tax invoice reference."""
    return await update_commercial_vat_status(db, deal_room_id, current_user.id, payload)
