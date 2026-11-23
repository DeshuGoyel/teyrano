"""
Slice S48: Capital Gains Tax (CGT) & Repatriation (Form 15CA/CB) Router
"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.repatriation import (
    RepatriationDeskUpdateRequest,
    CapitalGainsComputeRequest,
    CapitalGainsComputeResponse,
    RepatriationDeskResponse,
)
from app.services.repatriation import (
    get_or_create_repatriation_record,
    update_repatriation_record,
    compute_cgt_projection,
)

router = APIRouter(prefix="/deals/rooms", tags=["Repatriation & Tax Desk"])


@router.get("/{deal_room_id}/repatriation", response_model=RepatriationDeskResponse)
async def get_repatriation_desk(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve repatriation and capital gains tax status for a deal room."""
    return await get_or_create_repatriation_record(db, deal_room_id, current_user)


@router.patch("/{deal_room_id}/repatriation", response_model=RepatriationDeskResponse)
async def update_repatriation_desk(
    deal_room_id: str,
    payload: RepatriationDeskUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update acquisition/sale valuation, Form 15CA/CB compliance, or AD bank details."""
    return await update_repatriation_record(db, deal_room_id, payload, current_user)


@router.post("/repatriation/calculate-cgt", response_model=CapitalGainsComputeResponse)
async def calculate_capital_gains(
    payload: CapitalGainsComputeRequest,
    _current_user: User = Depends(get_current_user),
):
    """Statutory capital gains tax and Section 195 withholding TDS calculation engine."""
    return compute_cgt_projection(payload)
