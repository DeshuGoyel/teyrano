from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.tax_residency import (
    TaxResidencyResponse,
    TaxResidencyUpdate,
)
from app.services.tax_residency import (
    get_or_create_trc_record,
    update_trc_record,
)

router = APIRouter(prefix="/deals/rooms", tags=["Cross-Border Dual Tax Residency Certificate (TRC) Desk (S74)"])


@router.get("/{deal_room_id}/tax-residency", response_model=TaxResidencyResponse)
async def get_tax_residency_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve Tax Residency Certificate (TRC), Form 10F, and DTAA relief status."""
    return await get_or_create_trc_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/tax-residency/status", response_model=TaxResidencyResponse)
async def update_tax_residency_status_endpoint(
    deal_room_id: str,
    payload: TaxResidencyUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update TRC number, Form 10F acknowledgment, or treaty relief status."""
    return await update_trc_record(db, deal_room_id, current_user.id, payload)
