from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.family_office_governance import (
    FamilyOfficeGovernanceResponse,
    FamilyOfficeGovernanceUpdate,
)
from app.services.family_office_governance import (
    get_or_create_family_office_governance_record,
    update_family_office_governance_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["High-Net-Worth Cross-Border Family Office Real Estate Holding Trust Governance Desk (S88)"])


@router.get("/{deal_room_id}/family-office-governance", response_model=FamilyOfficeGovernanceResponse)
async def get_family_office_governance_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve family office real estate holding trust charter, supervisory council, and FATCA/CRS compliance status."""
    return await get_or_create_family_office_governance_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/family-office-governance/status", response_model=FamilyOfficeGovernanceResponse)
async def update_family_office_governance_status_endpoint(
    deal_room_id: str,
    payload: FamilyOfficeGovernanceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update family office governance charter ratification, audit firm, or supervisory council status."""
    return await update_family_office_governance_status(db, deal_room_id, current_user.id, payload)
