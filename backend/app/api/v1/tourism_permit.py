"""Holiday-home / short-term tourism permit desk endpoints (S69)."""
from typing import Tuple

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.tourism_permit import TourismPermitResponse, UpdateTourismPermitRequest
from app.services.tourism_permit import get_or_create_permit, update_permit

router = APIRouter(prefix="/deals/rooms", tags=["tourism-permit"])


@router.get("/{room_id}/tourism-permit", response_model=TourismPermitResponse)
async def read_tourism_permit(
    room_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TourismPermitResponse:
    record = await get_or_create_permit(room_id, current_user, db)
    return TourismPermitResponse.model_validate(record)


@router.patch("/{room_id}/tourism-permit", response_model=TourismPermitResponse)
async def update_tourism_permit(
    room_id: str,
    payload: UpdateTourismPermitRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> TourismPermitResponse:
    record, _role = await update_permit(room_id, payload, current_user, db)
    return TourismPermitResponse.model_validate(record)
