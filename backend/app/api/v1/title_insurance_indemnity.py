from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.title_insurance_indemnity import (
    TitleInsuranceIndemnityResponse,
    TitleInsuranceIndemnityUpdate,
)
from app.services.title_insurance_indemnity import (
    get_or_create_title_insurance_indemnity_record,
    update_title_insurance_indemnity_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Cross-Border Real Estate Title Insurance Defect Indemnity & Underwriting Desk (S89)"])


@router.get("/{deal_room_id}/title-insurance-indemnity", response_model=TitleInsuranceIndemnityResponse)
async def get_title_insurance_indemnity_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve cross-border title insurance underwriting, Schedule B clearance, and defect indemnity status."""
    return await get_or_create_title_insurance_indemnity_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/title-insurance-indemnity/status", response_model=TitleInsuranceIndemnityResponse)
async def update_title_insurance_indemnity_status_endpoint(
    deal_room_id: str,
    payload: TitleInsuranceIndemnityUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update title insurance policy binder, Schedule B exception clearance, or indemnity issuance."""
    return await update_title_insurance_indemnity_status(db, deal_room_id, current_user.id, payload)
