from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.asset_management import (
    RentalAssetResponse,
    RentalAssetUpdateRequest,
    RentalYieldComputeRequest,
    RentalYieldComputeResponse,
)
from app.services.asset_management import (
    get_or_create_asset_record,
    update_asset_record,
    compute_yield_projection,
)

router = APIRouter(prefix="/deals/rooms", tags=["Rental Yield & Asset Management Desk"])


@router.get("/{id}/asset-management", response_model=RentalAssetResponse)
async def get_rental_asset_record(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve or initialize post-closing rental asset, tenancy details, and net yield metrics."""
    return await get_or_create_asset_record(id, current_user, db)


@router.patch("/{id}/asset-management", response_model=RentalAssetResponse)
async def update_rental_asset(
    id: str,
    payload: RentalAssetUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update tenancy lease parameters, operating expenses, and recompute financial yields."""
    return await update_asset_record(id, payload, current_user, db)


@router.post("/asset-management/compute-yield", response_model=RentalYieldComputeResponse)
async def compute_yield(
    payload: RentalYieldComputeRequest,
    current_user: User = Depends(get_current_user),
):
    """Compute financial yield and statutory non-resident tax deduction projection."""
    return compute_yield_projection(payload)
