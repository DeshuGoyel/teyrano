"""Cross-border mortgage refinancing / equity-release desk endpoints (S70)."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.mortgage_refinancing import (
    MortgageRefinancingResponse,
    UpdateMortgageRefinancingRequest,
)
from app.services.mortgage_refinancing import (
    compute_equity_release,
    get_or_create_refinance,
    update_refinance,
)

router = APIRouter(prefix="/deals/rooms", tags=["mortgage-refinancing"])


@router.get("/{room_id}/mortgage-refinancing", response_model=MortgageRefinancingResponse)
async def read_mortgage_refinancing(
    room_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MortgageRefinancingResponse:
    record = await get_or_create_refinance(room_id, current_user, db)
    resp = MortgageRefinancingResponse.model_validate(record)
    resp.eligible_equity_release = compute_equity_release(record)
    return resp


@router.patch("/{room_id}/mortgage-refinancing", response_model=MortgageRefinancingResponse)
async def update_mortgage_refinancing(
    room_id: str,
    payload: UpdateMortgageRefinancingRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MortgageRefinancingResponse:
    record, _role = await update_refinance(room_id, payload, current_user, db)
    resp = MortgageRefinancingResponse.model_validate(record)
    resp.eligible_equity_release = compute_equity_release(record)
    return resp
