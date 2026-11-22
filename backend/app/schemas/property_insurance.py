from typing import Optional
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class CalculateInsurancePremiumRequest(BaseModel):
    policy_type: str = Field(default="comprehensive_package", description="title_indemnity, fire_hazard, landlord_liability, comprehensive_package")
    coverage_amount_usd: float = Field(default=500000.0, ge=10000.0)
    deductible_amount_usd: float = Field(default=1500.0, ge=0.0)
    title_defect_indemnity_active: bool = Field(default=True)
    natural_hazard_coverage: bool = Field(default=True)
    landlord_liability_active: bool = Field(default=True)


class UpdateInsurancePolicyRequest(BaseModel):
    status: str = Field(..., description="quote_requested, underwriter_review, binder_issued, policy_active, lapsed")
    underwriter_name: Optional[str] = None
    policy_number: Optional[str] = None
    binder_document_url: Optional[str] = None
    effective_date: Optional[str] = None
    expiry_date: Optional[str] = None
    notes: Optional[str] = None


class PropertyInsurancePolicyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    property_id: str
    policy_type: str
    underwriter_name: str
    policy_number: str
    coverage_amount_usd: float
    deductible_amount_usd: float
    annual_premium_usd: float
    title_defect_indemnity_active: bool
    natural_hazard_coverage: bool
    landlord_liability_active: bool
    status: str
    binder_document_url: str
    effective_date: Optional[str] = None
    expiry_date: Optional[str] = None
    notes: str
    disclaimer: str = (
        "Indicative premium estimate only. Teyrano is a technology platform, NOT an insurance underwriter or broker. "
        "Binding insurance coverage is underwritten directly by licensed insurance partners."
    )
    created_at: datetime
    updated_at: datetime
