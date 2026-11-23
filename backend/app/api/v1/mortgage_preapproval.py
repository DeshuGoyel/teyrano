from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.mortgage_preapproval import (
    MortgagePreApprovalResponse,
    CalculateMortgageEligibilityRequest,
    UpdateMortgageStatusRequest,
)
from app.services.mortgage_preapproval import (
    get_or_create_mortgage_preapproval,
    calculate_mortgage_eligibility,
    update_mortgage_preapproval_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Mortgage Pre-Approval Desk (S60)"])


@router.get("/{deal_room_id}/mortgage-preapproval", response_model=MortgagePreApprovalResponse)
async def get_mortgage_preapproval_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve cross-border mortgage pre-approval eligibility for the deal room."""
    return await get_or_create_mortgage_preapproval(db, deal_room_id, current_user.id)


@router.post("/{deal_room_id}/mortgage-preapproval/calculate", response_model=MortgagePreApprovalResponse)
async def calculate_mortgage_eligibility_endpoint(
    deal_room_id: str,
    payload: CalculateMortgageEligibilityRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Calculate indicative borrowing power and debt servicing ratio (LTV/FOIR)."""
    return await calculate_mortgage_eligibility(db, deal_room_id, current_user.id, payload)


@router.patch("/{deal_room_id}/mortgage-preapproval/status", response_model=MortgagePreApprovalResponse)
async def update_mortgage_status_endpoint(
    deal_room_id: str,
    payload: UpdateMortgageStatusRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update mortgage pre-approval workflow status or partner bank assignment."""
    return await update_mortgage_preapproval_status(db, deal_room_id, current_user.id, payload)
