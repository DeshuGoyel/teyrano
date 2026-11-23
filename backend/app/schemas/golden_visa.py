from typing import Optional
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class CalculateGoldenVisaEligibilityRequest(BaseModel):
    jurisdiction: str = Field(default="uae_golden_visa", description="uae_golden_visa, portugal_d2, spain_golden_visa, greece_golden_visa")
    property_equity_value_usd: float = Field(default=600000.0, ge=10000.0)
    mortgage_encumbrance_usd: float = Field(default=0.0, ge=0.0)
    family_dependents_included: int = Field(default=2, ge=0, le=20)
    fema_compliance_status: str = Field(default="compliant", description="compliant, non_applicable, review_needed")


class UpdateGoldenVisaStatusRequest(BaseModel):
    qualification_status: str = Field(..., description="eligible, documentation_pending, submitted_to_authority, visa_granted, ineligible")
    authority_reference_number: Optional[str] = None
    fema_compliance_status: Optional[str] = None
    notes: Optional[str] = None


class GoldenVisaQualificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    property_id: str
    buyer_id: str
    jurisdiction: str
    qualifying_threshold_usd: float
    property_equity_value_usd: float
    mortgage_encumbrance_usd: float
    unencumbered_equity_ratio: float
    fema_compliance_status: str
    qualification_status: str
    family_dependents_included: int
    authority_reference_number: str
    notes: str
    disclaimer: str = (
        "Statutory residency assessment estimate only. Teyrano is a technology platform, NOT an immigration consultancy or government authority. "
        "Residency visa granting is subject to official government immigration review and statutory verification."
    )
    created_at: datetime
    updated_at: datetime
