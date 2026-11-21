"""Slice S49: Cross-Border Estate Succession & Will Registration Desk Router"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.succession import (
    EstateSuccessionUpdateRequest,
    EstateSuccessionResponse,
)
from app.services.succession import (
    get_or_create_succession_record,
    update_succession_record,
)

router = APIRouter(prefix="/deals/rooms", tags=["Estate Succession & Will Registration Desk"])


@router.get("/{deal_room_id}/succession", response_model=EstateSuccessionResponse)
async def get_estate_succession_desk(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve cross-border will registration and estate succession status for a deal room."""
    return await get_or_create_succession_record(db, deal_room_id, current_user)


@router.patch("/{deal_room_id}/succession", response_model=EstateSuccessionResponse)
async def update_estate_succession_desk(
    deal_room_id: str,
    payload: EstateSuccessionUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update will registration reference, beneficiaries, executor, and custody details."""
    return await update_succession_record(db, deal_room_id, payload, current_user)
