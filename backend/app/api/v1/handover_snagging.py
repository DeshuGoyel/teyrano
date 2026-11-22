from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.handover_snagging import (
    HandoverSnaggingResponse,
    LogSnagsRequest,
    UpdateSnaggingStatusRequest,
)
from app.services.handover_snagging import (
    get_or_create_handover_snagging,
    log_snags_items,
    update_snagging_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Handover Snagging Desk (S61)"])


@router.get("/{deal_room_id}/handover-snagging", response_model=HandoverSnaggingResponse)
async def get_handover_snagging_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve snagging audit report and defect liability status."""
    return await get_or_create_handover_snagging(db, deal_room_id, current_user.id)


@router.post("/{deal_room_id}/handover-snagging/log-snags", response_model=HandoverSnaggingResponse)
async def log_snags_endpoint(
    deal_room_id: str,
    payload: LogSnagsRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Log or update snag items, category classification, and defect photos."""
    return await log_snags_items(db, deal_room_id, current_user.id, payload)


@router.patch("/{deal_room_id}/handover-snagging/status", response_model=HandoverSnaggingResponse)
async def update_snagging_status_endpoint(
    deal_room_id: str,
    payload: UpdateSnaggingStatusRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update snagging rectification status and signoff flags."""
    return await update_snagging_status(db, deal_room_id, current_user.id, payload)
