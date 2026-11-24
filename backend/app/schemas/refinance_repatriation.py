from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field, ConfigDict


RemittanceType = Literal[
    "outward_repatriation",
    "refinance_equity_release",
    "nre_deposit_transfer",
]

RefinanceRepatriationStatus = Literal[
    "application_draft",
    "ca_certified",
    "central_bank_cleared",
    "funds_transferred",
]


class RefinanceRepatriationCreate(BaseModel):
    remittance_type: RemittanceType = "outward_repatriation"
    source_country: str = Field("AE", max_length=10)
    destination_country: str = Field("IN", max_length=10)
    repatriation_amount_usd: float = Field(0.0, ge=0.0)
    authorized_dealer_bank: str = Field(..., max_length=100)
    rbi_lrs_clearance_ref: Optional[str] = Field(None, max_length=100)
    fema_15cb_cert_number: Optional[str] = Field(None, max_length=100)
    central_bank_approval_number: Optional[str] = Field(None, max_length=100)
    tax_withholding_usd: float = Field(0.0, ge=0.0)
    funds_credited: bool = False
    status: RefinanceRepatriationStatus = "application_draft"
    notes: Optional[str] = None


class RefinanceRepatriationUpdate(BaseModel):
    remittance_type: Optional[RemittanceType] = None
    repatriation_amount_usd: Optional[float] = Field(None, ge=0.0)
    authorized_dealer_bank: Optional[str] = Field(None, max_length=100)
    rbi_lrs_clearance_ref: Optional[str] = Field(None, max_length=100)
    fema_15cb_cert_number: Optional[str] = Field(None, max_length=100)
    central_bank_approval_number: Optional[str] = Field(None, max_length=100)
    tax_withholding_usd: Optional[float] = Field(None, ge=0.0)
    funds_credited: Optional[bool] = None
    status: Optional[RefinanceRepatriationStatus] = None
    notes: Optional[str] = None


class RefinanceRepatriationResponse(BaseModel):
    id: str
    deal_room_id: str
    applicant_user_id: Optional[str]
    remittance_type: str
    source_country: str
    destination_country: str
    repatriation_amount_usd: float
    authorized_dealer_bank: str
    rbi_lrs_clearance_ref: Optional[str]
    fema_15cb_cert_number: Optional[str]
    central_bank_approval_number: Optional[str]
    tax_withholding_usd: float
    funds_credited: bool
    status: str
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
