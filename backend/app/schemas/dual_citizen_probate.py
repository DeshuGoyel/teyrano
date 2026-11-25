from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class DualCitizenProbateCreate(BaseModel):
    primary_citizenship: Optional[str] = "in_india"
    secondary_citizenship: Optional[str] = "ae_uae"
    probate_jurisdiction: Optional[str] = "difc_wills_court"
    estate_gross_value_usd: Optional[float] = Field(default=850000.0, ge=0)
    estimated_stamp_duty_usd: Optional[float] = Field(default=17000.0, ge=0)
    applicable_treaty: Optional[str] = "India-UAE Bilateral Investment Treaty & Judicial Enforcement Protocol"
    probate_grant_reference: Optional[str] = None
    testamentary_executor_name: Optional[str] = "Emirates Trustee & Fiduciary Corp"
    apostilled_death_cert_ref: Optional[str] = None
    letters_of_administration_issued: Optional[bool] = False
    statutory_stamp_duty_cleared: Optional[bool] = False
    status: Optional[str] = "dossier_compilation"
    notes: Optional[str] = None


class DualCitizenProbateUpdate(BaseModel):
    primary_citizenship: Optional[str] = None
    secondary_citizenship: Optional[str] = None
    probate_jurisdiction: Optional[str] = None
    estate_gross_value_usd: Optional[float] = Field(default=None, ge=0)
    estimated_stamp_duty_usd: Optional[float] = Field(default=None, ge=0)
    applicable_treaty: Optional[str] = None
    probate_grant_reference: Optional[str] = None
    testamentary_executor_name: Optional[str] = None
    apostilled_death_cert_ref: Optional[str] = None
    letters_of_administration_issued: Optional[bool] = None
    statutory_stamp_duty_cleared: Optional[bool] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class DualCitizenProbateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    applicant_user_id: Optional[str] = None
    primary_citizenship: str
    secondary_citizenship: str
    probate_jurisdiction: str
    estate_gross_value_usd: float
    estimated_stamp_duty_usd: float
    applicable_treaty: str
    probate_grant_reference: Optional[str] = None
    testamentary_executor_name: str
    apostilled_death_cert_ref: Optional[str] = None
    letters_of_administration_issued: bool
    statutory_stamp_duty_cleared: bool
    status: str
    notes: Optional[str] = None
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime
