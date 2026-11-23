"""Slice S49: Cross-Border Estate Succession & Will Registration Desk Schemas"""
from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

STATUTORY_ESTATE_DISCLAIMER = (
    "Teyrano provides technology recordkeeping and document templates, not legal representation, "
    "formal probate administration, or statutory will execution. Cross-border estate succession plans "
    "must be executed before accredited legal authorities in the governing jurisdiction."
)


class EstateSuccessionUpdateRequest(BaseModel):
    status: Optional[str] = Field(None, description="draft | will_drafted | registered_with_authority | probate_ready")
    jurisdiction: Optional[str] = Field(None, description="AE_DIFC | IN_SUB_REGISTRAR | GB_PROBATE | US_ESTATE")
    registry_authority: Optional[str] = Field(None, description="e.g. DIFC Wills Service Centre")
    will_registration_ref: Optional[str] = None
    registration_date: Optional[date] = None

    primary_beneficiary_name: Optional[str] = None
    primary_beneficiary_relationship: Optional[str] = None
    primary_beneficiary_allocation_pct: Optional[float] = None

    contingent_beneficiary_name: Optional[str] = None
    contingent_beneficiary_allocation_pct: Optional[float] = None

    executor_name: Optional[str] = None
    executor_contact: Optional[str] = None
    custody_location: Optional[str] = None

    witness_count: Optional[int] = None
    is_notarized: Optional[bool] = None
    notes: Optional[str] = None


class EstateSuccessionResponse(BaseModel):
    id: str
    deal_room_id: str
    property_id: str
    owner_id: str
    status: str
    jurisdiction: str
    registry_authority: str
    will_registration_ref: Optional[str] = None
    registration_date: Optional[date] = None

    primary_beneficiary_name: Optional[str] = None
    primary_beneficiary_relationship: Optional[str] = None
    primary_beneficiary_allocation_pct: float = 100.0

    contingent_beneficiary_name: Optional[str] = None
    contingent_beneficiary_allocation_pct: float = 0.0

    executor_name: Optional[str] = None
    executor_contact: Optional[str] = None
    custody_location: Optional[str] = None

    witness_count: int = 0
    is_notarized: bool = False
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    statutory_disclaimer: str = Field(default=STATUTORY_ESTATE_DISCLAIMER)

    model_config = ConfigDict(from_attributes=True)
