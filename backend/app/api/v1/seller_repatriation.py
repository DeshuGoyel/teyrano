from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.seller_repatriation import (
    SellerRepatriationClearanceResponse,
    SellerRepatriationCalculationRequest,
    SellerRepatriationClearanceUpdate,
)
from app.services.seller_repatriation import (
    get_or_create_seller_repatriation_record,
    calculate_seller_repatriation,
    update_seller_repatriation_clearance,
)

router = APIRouter(
    prefix="/deals/rooms",
    tags=["Cross-Border Seller Capital Gains & Repatriation Clearance Desk (S68)"],
)


@router.get("/{deal_room_id}/seller-repatriation", response_model=SellerRepatriationClearanceResponse)
async def get_seller_repatriation_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve capital gains tax calculation and 15CA/CB repatriation clearance."""
    return await get_or_create_seller_repatriation_record(db, deal_room_id, current_user.id)


@router.post("/{deal_room_id}/seller-repatriation/calculate", response_model=SellerRepatriationClearanceResponse)
async def calculate_seller_repatriation_endpoint(
    deal_room_id: str,
    payload: SellerRepatriationCalculationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Recalculate indexed capital gains and DTAA treaty withholding tax."""
    return await calculate_seller_repatriation(db, deal_room_id, current_user.id, payload)


@router.patch("/{deal_room_id}/seller-repatriation/clearance", response_model=SellerRepatriationClearanceResponse)
async def update_seller_repatriation_clearance_endpoint(
    deal_room_id: str,
    payload: SellerRepatriationClearanceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update Chartered Accountant Form 15CA/CB UDIN verification and bank repatriation clearance."""
    return await update_seller_repatriation_clearance(db, deal_room_id, current_user.id, payload)
