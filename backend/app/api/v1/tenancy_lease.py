from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.tenancy_lease import (
    TenancyLeaseResponse,
    TenancyLeaseUpdate,
)
from app.services.tenancy_lease import (
    get_or_create_tenancy_record,
    update_tenancy_record,
)

router = APIRouter(prefix="/deals/rooms", tags=["Tenant Management & Smart Rent Ledger Desk (S73)"])


@router.get("/{deal_room_id}/tenancy-lease", response_model=TenancyLeaseResponse)
async def get_tenancy_lease_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve tenant lease details, Ejari certification, and rent ledger."""
    return await get_or_create_tenancy_record(db, deal_room_id, current_user.id)


@router.patch("/{deal_room_id}/tenancy-lease/status", response_model=TenancyLeaseResponse)
async def update_tenancy_lease_status_endpoint(
    deal_room_id: str,
    payload: TenancyLeaseUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update lease rent status, Ejari number, or maintenance deductions."""
    return await update_tenancy_record(db, deal_room_id, current_user.id, payload)
