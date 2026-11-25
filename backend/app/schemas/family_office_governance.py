from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class FamilyOfficeGovernanceCreate(BaseModel):
    family_office_name: Optional[str] = "Al Zahrani & Singhania Global Heritage SFO"
    holding_jurisdiction: Optional[str] = "difc_family_office"
    statutory_license_number: Optional[str] = "FO-REG-DIFC-2026-119"
    portfolio_properties_count: Optional[int] = Field(default=6, ge=1)
    aggregate_holding_equity_usd: Optional[float] = Field(default=12500000.0, ge=0)
    cross_border_beneficiaries_count: Optional[int] = Field(default=4, ge=1)
    charter_document_ref: Optional[str] = None
    supervisory_council_chair: Optional[str] = "Karan Singhania"
    statutory_audit_firm: Optional[str] = "PricewaterhouseCoopers ME"
    governance_charter_ratified: Optional[bool] = False
    kyc_fatca_crs_cleared: Optional[bool] = True
    status: Optional[str] = "charter_drafting"
    notes: Optional[str] = None


class FamilyOfficeGovernanceUpdate(BaseModel):
    family_office_name: Optional[str] = None
    holding_jurisdiction: Optional[str] = None
    statutory_license_number: Optional[str] = None
    portfolio_properties_count: Optional[int] = Field(default=None, ge=1)
    aggregate_holding_equity_usd: Optional[float] = Field(default=None, ge=0)
    cross_border_beneficiaries_count: Optional[int] = Field(default=None, ge=1)
    charter_document_ref: Optional[str] = None
    supervisory_council_chair: Optional[str] = None
    statutory_audit_firm: Optional[str] = None
    governance_charter_ratified: Optional[bool] = None
    kyc_fatca_crs_cleared: Optional[bool] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class FamilyOfficeGovernanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    applicant_user_id: Optional[str] = None
    family_office_name: str
    holding_jurisdiction: str
    statutory_license_number: str
    portfolio_properties_count: int
    aggregate_holding_equity_usd: float
    cross_border_beneficiaries_count: int
    charter_document_ref: Optional[str] = None
    supervisory_council_chair: str
    statutory_audit_firm: str
    governance_charter_ratified: bool
    kyc_fatca_crs_cleared: bool
    status: str
    notes: Optional[str] = None
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime
