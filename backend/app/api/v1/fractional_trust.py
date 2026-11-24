from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.fractional_trust import (
    FractionalTrustResponse,
    FractionalTrustUpdate,
)
from app.services.fractional_trust import (
    get_or_create_fractional_trust_record,
    update_fractional_trust_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Cross-Border Fractional Ownership & Co-Investment Trust Desk (S83)"])


@router.get("/{deal_room_id}/fractional-trust", response_model=FractionalTrustResponse)
async def get_fractional_trust_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve fractional trust, SPV equity partitioning, and co-investment status."""
    return await get_or_create_fractional_trust_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/fractional-trust/status", response_model=FractionalTrustResponse)
async def update_fractional_trust_status_endpoint(
    deal_room_id: str,
    payload: FractionalTrustUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update fractional trust structure, deed status, or share allotment."""
    return await update_fractional_trust_status(db, deal_room_id, current_user.id, payload)
