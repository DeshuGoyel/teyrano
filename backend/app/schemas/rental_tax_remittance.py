from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class RentalTaxRemittanceCreate(BaseModel):
    landlord_residency: Optional[str] = "non_resident_expat"
    tax_jurisdiction: Optional[str] = "in_incometax_sec195"
    gross_annual_rent_usd: Optional[float] = Field(default=36000.0, ge=0)
    withholding_tax_rate_pct: Optional[float] = Field(default=31.2, ge=0, le=100)
    statutory_tds_deducted_usd: Optional[float] = Field(default=11232.0, ge=0)
    net_remittable_rent_usd: Optional[float] = Field(default=24768.0, ge=0)
    tan_deductor_number: Optional[str] = "DELT12345E"
    form_15cb_cert_number: Optional[str] = None
    form_15ca_ack_number: Optional[str] = None
    lower_deduction_cert_197: Optional[str] = None
    remittance_cleared: Optional[bool] = False
    status: Optional[str] = "assessment_pending"
    notes: Optional[str] = None

class RentalTaxRemittanceUpdate(BaseModel):
    landlord_residency: Optional[str] = None
    tax_jurisdiction: Optional[str] = None
    gross_annual_rent_usd: Optional[float] = Field(default=None, ge=0)
    withholding_tax_rate_pct: Optional[float] = Field(default=None, ge=0, le=100)
    statutory_tds_deducted_usd: Optional[float] = Field(default=None, ge=0)
    net_remittable_rent_usd: Optional[float] = Field(default=None, ge=0)
    tan_deductor_number: Optional[str] = None
    form_15cb_cert_number: Optional[str] = None
    form_15ca_ack_number: Optional[str] = None
    lower_deduction_cert_197: Optional[str] = None
    remittance_cleared: Optional[bool] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class RentalTaxRemittanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    applicant_user_id: Optional[str] = None
    landlord_residency: str
    tax_jurisdiction: str
    gross_annual_rent_usd: float
    withholding_tax_rate_pct: float
    statutory_tds_deducted_usd: float
    net_remittable_rent_usd: float
    tan_deductor_number: str
    form_15cb_cert_number: Optional[str] = None
    form_15ca_ack_number: Optional[str] = None
    lower_deduction_cert_197: Optional[str] = None
    remittance_cleared: bool
    status: str
    notes: Optional[str] = None
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime
