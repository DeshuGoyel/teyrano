"""Slice S50: Cross-Border Digital Property Passport & Master Transaction Dossier Router"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.passport import (
    PropertyPassportGenerateRequest,
    PropertyPassportResponse,
    PropertyPassportVerificationResponse,
)
from app.services.passport import (
    generate_property_passport,
    get_or_create_property_passport,
    verify_property_passport_by_number,
)

router = APIRouter(tags=["Digital Property Passport & Master Dossier"])


@router.get("/deals/rooms/{deal_room_id}/passport", response_model=PropertyPassportResponse)
async def get_property_passport(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve the digital property passport and sealed audit dossier for a deal room."""
    return await get_or_create_property_passport(db, deal_room_id, current_user)


@router.post("/deals/rooms/{deal_room_id}/passport/generate", response_model=PropertyPassportResponse)
async def create_or_seal_property_passport(
    deal_room_id: str,
    payload: PropertyPassportGenerateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate or re-seal the tamper-evident cryptographic property passport."""
    return await generate_property_passport(
        db=db,
        deal_room_id=deal_room_id,
        current_user=current_user,
        jurisdiction=payload.jurisdiction,
        notes=payload.notes,
    )


@router.get("/passport/verify/{passport_number}", response_model=PropertyPassportVerificationResponse)
async def verify_passport(
    passport_number: str,
    db: AsyncSession = Depends(get_db),
):
    """Public verification endpoint to authenticate a property passport by its number or SHA256 checksum."""
    return await verify_property_passport_by_number(db, passport_number)
