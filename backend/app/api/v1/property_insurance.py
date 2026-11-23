from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.property_insurance import (
    PropertyInsurancePolicyResponse,
    CalculateInsurancePremiumRequest,
    UpdateInsurancePolicyRequest,
)
from app.services.property_insurance import (
    get_or_create_insurance_policy,
    calculate_insurance_premium,
    update_insurance_policy,
)

router = APIRouter(prefix="/deals/rooms", tags=["Property & Title Insurance Protection Desk (S63)"])


@router.get("/{deal_room_id}/property-insurance", response_model=PropertyInsurancePolicyResponse)
async def get_property_insurance_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve indicative title defect and home insurance policy record."""
    return await get_or_create_insurance_policy(db, deal_room_id, current_user.id)


@router.post("/{deal_room_id}/property-insurance/calculate", response_model=PropertyInsurancePolicyResponse)
async def calculate_property_insurance_endpoint(
    deal_room_id: str,
    payload: CalculateInsurancePremiumRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Calculate indicative annual insurance premium and underwriter quota."""
    return await calculate_insurance_premium(db, deal_room_id, current_user.id, payload)


@router.patch("/{deal_room_id}/property-insurance/status", response_model=PropertyInsurancePolicyResponse)
async def update_property_insurance_status_endpoint(
    deal_room_id: str,
    payload: UpdateInsurancePolicyRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update policy binder issuance, active status, or policy number."""
    return await update_insurance_policy(db, deal_room_id, current_user.id, payload)
