from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.golden_visa import (
    GoldenVisaQualificationResponse,
    CalculateGoldenVisaEligibilityRequest,
    UpdateGoldenVisaStatusRequest,
)
from app.services.golden_visa import (
    get_or_create_golden_visa_qualification,
    calculate_golden_visa_eligibility,
    update_golden_visa_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Golden Visa & Real Estate Residency Qualification Desk (S64)"])


@router.get("/{deal_room_id}/golden-visa", response_model=GoldenVisaQualificationResponse)
async def get_golden_visa_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve Golden Visa and real estate residency qualification dossier."""
    return await get_or_create_golden_visa_qualification(db, deal_room_id, current_user.id)


@router.post("/{deal_room_id}/golden-visa/calculate", response_model=GoldenVisaQualificationResponse)
async def calculate_golden_visa_endpoint(
    deal_room_id: str,
    payload: CalculateGoldenVisaEligibilityRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Calculate unencumbered equity ratio and statutory investment threshold eligibility."""
    return await calculate_golden_visa_eligibility(db, deal_room_id, current_user.id, payload)


@router.patch("/{deal_room_id}/golden-visa/status", response_model=GoldenVisaQualificationResponse)
async def update_golden_visa_status_endpoint(
    deal_room_id: str,
    payload: UpdateGoldenVisaStatusRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update immigration authority submission reference or qualification status."""
    return await update_golden_visa_status(db, deal_room_id, current_user.id, payload)
