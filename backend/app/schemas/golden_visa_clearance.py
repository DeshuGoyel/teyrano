from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field, ConfigDict


GoldenVisaStatus = Literal[
    "pre_screening",
    "dld_attested",
    "gdrfa_submitted",
    "approved_in_principle",
    "visa_stamped",
    "rejected",
]


class GoldenVisaClearanceCreate(BaseModel):
    jurisdiction: str = Field("uae_dubai", max_length=50)
    qualifying_property_value_aed: float = Field(2000000.0, ge=0.0)
    mortgage_equity_paid_aed: float = Field(2000000.0, ge=0.0)
    investment_threshold_aed: float = Field(2000000.0, ge=0.0)
    is_eligible: bool = True
    dld_certificate_reference: Optional[str] = Field(None, max_length=100)
    gdrfa_application_number: Optional[str] = Field(None, max_length=100)
    medical_insurance_cleared: bool = False
    dependent_quota_count: int = Field(0, ge=0)
    status: GoldenVisaStatus = "pre_screening"
    notes: Optional[str] = None


class GoldenVisaClearanceUpdate(BaseModel):
    jurisdiction: Optional[str] = Field(None, max_length=50)
    qualifying_property_value_aed: Optional[float] = Field(None, ge=0.0)
    mortgage_equity_paid_aed: Optional[float] = Field(None, ge=0.0)
    investment_threshold_aed: Optional[float] = Field(None, ge=0.0)
    is_eligible: Optional[bool] = None
    dld_certificate_reference: Optional[str] = Field(None, max_length=100)
    gdrfa_application_number: Optional[str] = Field(None, max_length=100)
    medical_insurance_cleared: Optional[bool] = None
    dependent_quota_count: Optional[int] = Field(None, ge=0)
    status: Optional[GoldenVisaStatus] = None
    notes: Optional[str] = None


class GoldenVisaClearanceResponse(BaseModel):
    id: str
    deal_room_id: str
    applicant_user_id: Optional[str]
    jurisdiction: str
    qualifying_property_value_aed: float
    mortgage_equity_paid_aed: float
    investment_threshold_aed: float
    is_eligible: bool
    dld_certificate_reference: Optional[str]
    gdrfa_application_number: Optional[str]
    medical_insurance_cleared: bool
    dependent_quota_count: int
    status: str
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
