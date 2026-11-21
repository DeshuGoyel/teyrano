from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.possession_handover import (
    PossessionHandoverResponse,
    CreateSnagItemRequest,
    UpdateSnagStatusRequest,
    RecordMeterReadingRequest,
    AcknowledgeKeyHandoverRequest,
)
from app.services.possession_handover import (
    get_or_create_handover,
    add_snag_item,
    update_snag_status,
    record_meter_readings,
    acknowledge_key_handover,
)

router = APIRouter(prefix="/deals/rooms", tags=["Possession & Handover"])


@router.get("/{id}/possession-handover", response_model=PossessionHandoverResponse)
async def get_possession_handover(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve or initialize the possession handover record, inspection snag list, and utility meter status."""
    return await get_or_create_handover(id, current_user, db)


@router.post("/{id}/possession-handover/snags", response_model=PossessionHandoverResponse)
async def create_snag_item(
    id: str,
    payload: CreateSnagItemRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Log a property defect or snag item identified during pre-handover physical walk-through."""
    return await add_snag_item(id, payload, current_user, db)


@router.patch("/{id}/possession-handover/snags/{snag_id}", response_model=PossessionHandoverResponse)
async def update_snag_item_status(
    id: str,
    snag_id: str,
    payload: UpdateSnagStatusRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update a snag item's rectification or acceptance status."""
    return await update_snag_status(id, snag_id, payload, current_user, db)


@router.post("/{id}/possession-handover/meter-readings", response_model=PossessionHandoverResponse)
async def update_meter_readings(
    id: str,
    payload: RecordMeterReadingRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record verified utility meter readings (DEWA, Adani, BSES, etc.) and clearance certificates."""
    return await record_meter_readings(id, payload, current_user, db)


@router.post("/{id}/possession-handover/acknowledge-keys", response_model=PossessionHandoverResponse)
async def acknowledge_keys(
    id: str,
    payload: AcknowledgeKeyHandoverRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Execute dual-key release (seller) and receipt acknowledgment (buyer)."""
    return await acknowledge_key_handover(id, payload, current_user, db)
