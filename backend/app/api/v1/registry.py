"""Registry price observations: record what a registry actually showed.

Every read is scoped to the caller's active workspace (default-deny: a
stranger gets 404). Where no observation exists for a property, the API
returns an empty list and the UI says "no verified registry data yet" - the
API never estimates.
"""
from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user, get_active_workspace, log_audit_event
from app.models.models import User, Membership
from app.models.property import Listing
from app.models.registry import RegistryObservation

router = APIRouter(prefix="/registry-observations", tags=["Registry Observations"])


class RegistryObservationCreate(BaseModel):
    listing_id: str = Field(..., min_length=1, max_length=36)
    observed_price: Decimal = Field(..., gt=0)
    currency: str = Field(default="INR", max_length=10)
    observed_on: date
    source: str = Field(..., min_length=1, max_length=200)


class RegistryObservationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    property_id: str
    observed_price: Decimal
    currency: str
    observed_on: date
    source: str
    created_at: Optional[datetime] = None


@router.post("", response_model=RegistryObservationOut, status_code=status.HTTP_201_CREATED)
async def record_observation(
    payload: RegistryObservationCreate,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> RegistryObservationOut:
    listing = (await db.execute(select(Listing).where(Listing.id == payload.listing_id))).scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=404, detail=f"Listing {payload.listing_id} not found")

    observation = RegistryObservation(
        property_id=listing.property_id,
        workspace_id=membership.workspace_id,
        recorded_by_user_id=current_user.id,
        observed_price=payload.observed_price,
        currency=payload.currency.upper(),
        observed_on=payload.observed_on,
        source=payload.source,
    )
    db.add(observation)
    await db.commit()
    await db.refresh(observation)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="registry_observation.recorded",
        entity=f"registry_observation:{observation.id}",
        metadata_info={"workspace_id": membership.workspace_id, "property_id": listing.property_id},
    )
    return RegistryObservationOut.model_validate(observation)


@router.get("", response_model=List[RegistryObservationOut])
async def list_observations(
    listing_id: Optional[str] = None,
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
) -> List[RegistryObservationOut]:
    query = select(RegistryObservation).where(
        RegistryObservation.workspace_id == membership.workspace_id,
    ).order_by(RegistryObservation.observed_on)
    if listing_id:
        listing = (await db.execute(select(Listing).where(Listing.id == listing_id))).scalar_one_or_none()
        if not listing:
            raise HTTPException(status_code=404, detail="Listing not found")
        query = query.where(RegistryObservation.property_id == listing.property_id)
    rows = (await db.execute(query)).scalars().all()
    return [RegistryObservationOut.model_validate(row) for row in rows]
