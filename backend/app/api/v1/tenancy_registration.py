"""API Router for Digital Tenant Onboarding & Municipal Tenancy Registration (Slice S59)."""
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.tenancy_registration import (
    DigitalTenancyResponse,
    CreateTenancyRegistrationRequest,
    UpdateTenancyStatusRequest,
)
from app.services import tenancy_registration as tenancy_service

router = APIRouter(prefix="/deals/rooms", tags=["Digital Tenancy Registration"])


@router.get(
    "/{deal_room_id}/tenancy-registration",
    response_model=DigitalTenancyResponse,
    status_code=status.HTTP_200_OK,
)
async def get_tenancy_registration(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve or initialize post-closing digital tenancy registration record."""
    return await tenancy_service.get_or_create_tenancy_registration(
        db=db, deal_room_id=deal_room_id, current_user=current_user
    )


@router.post(
    "/{deal_room_id}/tenancy-registration/create",
    response_model=DigitalTenancyResponse,
    status_code=status.HTTP_200_OK,
)
async def create_or_update_tenancy(
    deal_room_id: str,
    payload: CreateTenancyRegistrationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create or update digital lease agreement and tenant KYC parameters."""
    return await tenancy_service.create_or_update_tenancy(
        db=db, deal_room_id=deal_room_id, payload=payload, current_user=current_user
    )


@router.patch(
    "/{deal_room_id}/tenancy-registration/status",
    response_model=DigitalTenancyResponse,
    status_code=status.HTTP_200_OK,
)
async def update_tenancy_status(
    deal_room_id: str,
    payload: UpdateTenancyStatusRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update registration status (e.g. submitted_to_portal, ejari_certificate_issued)."""
    return await tenancy_service.update_tenancy_status(
        db=db, deal_room_id=deal_room_id, payload=payload, current_user=current_user
    )
