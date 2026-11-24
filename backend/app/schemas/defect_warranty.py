from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class DefectWarrantyCreate(BaseModel):
    contractor_name: Optional[str] = "Arabtec Construction LLC"
    decennial_liability_years: Optional[int] = Field(default=10, ge=0)
    statutory_regime: Optional[str] = "uae_civil_code_art880"
    retention_escrow_amount_usd: Optional[float] = Field(default=30000.0, ge=0)
    retention_pct: Optional[float] = Field(default=5.0, ge=0)
    defects_liability_end_date: Optional[str] = "2027-11-24"
    snagging_audit_cleared: Optional[bool] = False
    retention_released: Optional[bool] = False
    warranty_certificate_number: Optional[str] = None
    escrow_retention_release_ref: Optional[str] = None
    status: Optional[str] = "active_liability"
    notes: Optional[str] = None

class DefectWarrantyUpdate(BaseModel):
    contractor_name: Optional[str] = None
    decennial_liability_years: Optional[int] = Field(default=None, ge=0)
    statutory_regime: Optional[str] = None
    retention_escrow_amount_usd: Optional[float] = Field(default=None, ge=0)
    retention_pct: Optional[float] = Field(default=None, ge=0)
    defects_liability_end_date: Optional[str] = None
    snagging_audit_cleared: Optional[bool] = None
    retention_released: Optional[bool] = None
    warranty_certificate_number: Optional[str] = None
    escrow_retention_release_ref: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class DefectWarrantyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    applicant_user_id: Optional[str] = None
    contractor_name: str
    decennial_liability_years: int
    statutory_regime: str
    retention_escrow_amount_usd: float
    retention_pct: float
    defects_liability_end_date: str
    snagging_audit_cleared: bool
    retention_released: bool
    warranty_certificate_number: Optional[str] = None
    escrow_retention_release_ref: Optional[str] = None
    status: str
    notes: Optional[str] = None
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime
