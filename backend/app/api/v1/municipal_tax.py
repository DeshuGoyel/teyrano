from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.municipal_tax import (
    MunicipalTaxResponse,
    CreateOrUpdateMunicipalTaxRequest,
    UpdateMunicipalTaxStatusRequest,
)
from app.services.municipal_tax import (
    get_or_create_municipal_tax,
    create_or_update_municipal_tax,
    update_municipal_tax_status,
)

router = APIRouter(prefix="/deals/rooms", tags=["Municipal Tax & Form 15CA/CB Filing Desk (S62)"])


@router.get("/{deal_room_id}/municipal-tax", response_model=MunicipalTaxResponse)
async def get_municipal_tax_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve municipal property tax assessment and Form 15CA/CB status."""
    return await get_or_create_municipal_tax(db, deal_room_id, current_user.id)


@router.post("/{deal_room_id}/municipal-tax", response_model=MunicipalTaxResponse)
async def create_or_update_municipal_tax_endpoint(
    deal_room_id: str,
    payload: CreateOrUpdateMunicipalTaxRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create or update municipal property tax assessment parameters."""
    return await create_or_update_municipal_tax(db, deal_room_id, current_user.id, payload)


@router.patch("/{deal_room_id}/municipal-tax/status", response_model=MunicipalTaxResponse)
async def update_municipal_tax_status_endpoint(
    deal_room_id: str,
    payload: UpdateMunicipalTaxStatusRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update tax challan payment status or CA Form 15CB certification status."""
    return await update_municipal_tax_status(db, deal_room_id, current_user.id, payload)
