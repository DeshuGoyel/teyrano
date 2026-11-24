from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.rental_tax_remittance import (
    RentalTaxRemittanceResponse,
    RentalTaxRemittanceUpdate,
)
from app.services.rental_tax_remittance import (
    get_or_create_rental_tax_remittance_record,
    update_rental_tax_remittance_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Non-Resident Direct Rental Income Remittance & Withholding Tax Clearance Desk (S85)"])


@router.get("/{deal_room_id}/rental-tax-remittance", response_model=RentalTaxRemittanceResponse)
async def get_rental_tax_remittance_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve non-resident rental income withholding tax (TDS Sec 195) and Form 15CA remittance clearance."""
    return await get_or_create_rental_tax_remittance_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/rental-tax-remittance/status", response_model=RentalTaxRemittanceResponse)
async def update_rental_tax_remittance_status_endpoint(
    deal_room_id: str,
    payload: RentalTaxRemittanceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update rental withholding tax assessment, 15CA filing status, or bank remittance dispatch."""
    return await update_rental_tax_remittance_status(db, deal_room_id, current_user.id, payload)
