from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.succession_will import (
    SuccessionWillResponse,
    SuccessionWillUpdate,
)
from app.services.succession_will import (
    get_or_create_will_record,
    update_will_record,
)

router = APIRouter(prefix="/deals/rooms", tags=["Cross-Border Inheritance & Succession Will Desk (S72)"])


@router.get("/{deal_room_id}/succession-will", response_model=SuccessionWillResponse)
async def get_succession_will_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve cross-border succession will and probate registry status."""
    return await get_or_create_will_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/succession-will/status", response_model=SuccessionWillResponse)
async def update_succession_will_status_endpoint(
    deal_room_id: str,
    payload: SuccessionWillUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update will registration number, notarization, or probate milestone."""
    return await update_will_record(db, deal_room_id, current_user.id, payload)
