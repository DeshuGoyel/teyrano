from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.ownership_partition import (
    OwnershipPartitionResponse,
    OwnershipPartitionUpdate,
)
from app.services.ownership_partition import (
    get_or_create_partition_record,
    update_partition_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Cross-Border Joint Ownership Partition & Separation Desk (S76)"])


@router.get("/{deal_room_id}/ownership-partition", response_model=OwnershipPartitionResponse)
async def get_ownership_partition_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve joint ownership partition structure, partner buyout valuation, and settlement status."""
    return await get_or_create_partition_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/ownership-partition/status", response_model=OwnershipPartitionResponse)
async def update_ownership_partition_status_endpoint(
    deal_room_id: str,
    payload: OwnershipPartitionUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update partition settlement agreement, buyout escrow funding, or registry registration."""
    return await update_partition_status(db, deal_room_id, current_user.id, payload)
