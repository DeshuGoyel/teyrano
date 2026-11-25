from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.distressed_liquidation_auction import (
    DistressedLiquidationAuctionResponse,
    DistressedLiquidationAuctionUpdate,
)
from app.services.distressed_liquidation_auction import (
    get_or_create_distressed_liquidation_auction_record,
    update_distressed_liquidation_auction_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Expat Distressed Property Fire-Sale Auction & Sub-Registrar NOC Expedited Liquidation Desk (S90)"])


@router.get("/{deal_room_id}/distressed-liquidation-auction", response_model=DistressedLiquidationAuctionResponse)
async def get_distressed_liquidation_auction_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve distressed liquidation auction reserve, bank mortgage payoff, and expedited sub-registrar NOC status."""
    return await get_or_create_distressed_liquidation_auction_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/distressed-liquidation-auction/status", response_model=DistressedLiquidationAuctionResponse)
async def update_distressed_liquidation_auction_status_endpoint(
    deal_room_id: str,
    payload: DistressedLiquidationAuctionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update distressed auction reserve met status, bank liability NOC clearance, or sub-registrar slot."""
    return await update_distressed_liquidation_auction_status(db, deal_room_id, current_user.id, payload)
