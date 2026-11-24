from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.golden_visa_clearance import (
    GoldenVisaClearanceResponse,
    GoldenVisaClearanceUpdate,
)
from app.services.golden_visa_clearance import (
    get_or_create_golden_visa_clearance_record,
    update_golden_visa_clearance_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Golden Visa Real Estate Investment Desk (S81)"])


@router.get("/{deal_room_id}/golden-visa-clearance", response_model=GoldenVisaClearanceResponse)
async def get_golden_visa_clearance_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve 10-Year Real Estate Golden Visa qualification and GDRFA clearance record."""
    return await get_or_create_golden_visa_clearance_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/golden-visa-clearance/status", response_model=GoldenVisaClearanceResponse)
async def update_golden_visa_clearance_status_endpoint(
    deal_room_id: str,
    payload: GoldenVisaClearanceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update Golden Visa status, GDRFA application number, or medical clearance."""
    return await update_golden_visa_clearance_status(db, deal_room_id, current_user.id, payload)
