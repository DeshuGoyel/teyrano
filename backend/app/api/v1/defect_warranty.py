from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.defect_warranty import (
    DefectWarrantyResponse,
    DefectWarrantyUpdate,
)
from app.services.defect_warranty import (
    get_or_create_defect_warranty_record,
    update_defect_warranty_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Construction Defect Latent Warranty & Contractor Retention Escrow Desk (S84)"])


@router.get("/{deal_room_id}/defect-warranty", response_model=DefectWarrantyResponse)
async def get_defect_warranty_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve decennial liability, contractor defect warranty, and retention escrow status."""
    return await get_or_create_defect_warranty_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/defect-warranty/status", response_model=DefectWarrantyResponse)
async def update_defect_warranty_status_endpoint(
    deal_room_id: str,
    payload: DefectWarrantyUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update defect warranty status, snagging audit clearance, or retention fund release."""
    return await update_defect_warranty_status(db, deal_room_id, current_user.id, payload)
