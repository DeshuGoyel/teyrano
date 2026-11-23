"""Slice S51: Cross-Border Tax Treaty (DTAA) & Foreign Tax Credit (FTC) Optimizer Router"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.dtaa import (
    DTAAReliefResponse,
    DTAAReliefUpdateRequest,
    StatutoryChallanPackResponse,
)
from app.services.dtaa import (
    get_or_create_dtaa_relief,
    update_dtaa_relief,
    generate_statutory_challan_pack,
)

router = APIRouter(tags=["Tax Treaty (DTAA) & Foreign Tax Credit Optimizer"])


@router.get("/deals/rooms/{deal_room_id}/dtaa", response_model=DTAAReliefResponse)
async def get_dtaa_relief(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve double tax treaty relief configuration, article mappings, and FTC eligibility."""
    return await get_or_create_dtaa_relief(db, deal_room_id, current_user)


@router.patch("/deals/rooms/{deal_room_id}/dtaa", response_model=DTAAReliefResponse)
async def patch_dtaa_relief(
    deal_room_id: str,
    payload: DTAAReliefUpdateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update tax residency certificate (TRC) ref, Form 10F status, or TDS challan details."""
    return await update_dtaa_relief(db, deal_room_id, payload, current_user)


@router.get("/deals/rooms/{deal_room_id}/dtaa/challan-pack", response_model=StatutoryChallanPackResponse)
async def get_challan_pack(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate structured statutory Form 15CA Part C and Form 15CB UDIN certification pack."""
    return await generate_statutory_challan_pack(db, deal_room_id, current_user)
