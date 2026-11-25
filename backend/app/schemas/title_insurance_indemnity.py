from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class TitleInsuranceIndemnityCreate(BaseModel):
    underwriter_name: Optional[str] = "First American Title Insurance Co."
    policy_jurisdiction: Optional[str] = "ae_difc_dld"
    insured_property_value_usd: Optional[float] = Field(default=850000.0, ge=0)
    one_time_premium_usd: Optional[float] = Field(default=3400.0, ge=0)
    survey_defect_rider_included: Optional[bool] = True
    unknown_heir_claim_covered: Optional[bool] = True
    policy_binder_reference: Optional[str] = None
    commitment_schedule_b_cleared: Optional[bool] = False
    indemnity_policy_issued: Optional[bool] = False
    status: Optional[str] = "underwriting_review"
    notes: Optional[str] = None


class TitleInsuranceIndemnityUpdate(BaseModel):
    underwriter_name: Optional[str] = None
    policy_jurisdiction: Optional[str] = None
    insured_property_value_usd: Optional[float] = Field(default=None, ge=0)
    one_time_premium_usd: Optional[float] = Field(default=None, ge=0)
    survey_defect_rider_included: Optional[bool] = None
    unknown_heir_claim_covered: Optional[bool] = None
    policy_binder_reference: Optional[str] = None
    commitment_schedule_b_cleared: Optional[bool] = None
    indemnity_policy_issued: Optional[bool] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class TitleInsuranceIndemnityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    applicant_user_id: Optional[str] = None
    underwriter_name: str
    policy_jurisdiction: str
    insured_property_value_usd: float
    one_time_premium_usd: float
    survey_defect_rider_included: bool
    unknown_heir_claim_covered: bool
    policy_binder_reference: Optional[str] = None
    commitment_schedule_b_cleared: bool
    indemnity_policy_issued: bool
    status: str
    notes: Optional[str] = None
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime
