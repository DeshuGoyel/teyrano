"""
Slice S48: Capital Gains Tax (CGT) & Repatriation (Form 15CA/CB) Schemas
"""
from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


STATUTORY_HONESTY_DISCLAIMER = (
    "Teyrano is a technology platform and not a Chartered Accountant, tax practitioner, or "
    "Authorized Dealer bank. All capital gains estimates and Form 15CA/CB compliance checklists "
    "are indicative figures based on statutory tax rules for cross-border planning."
)


class RepatriationDeskUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Optional[str] = Field(None, description="draft | ca_certification_pending | form_15ca_filed | bank_cleared | remitted")
    currency: Optional[str] = None
    acquisition_date: Optional[date] = None
    acquisition_cost: Optional[float] = Field(None, ge=0.0)
    sale_date: Optional[date] = None
    projected_sale_price: Optional[float] = Field(None, ge=0.0)
    applicable_tax_rate_pct: Optional[float] = Field(None, ge=0.0, le=100.0)
    section_195_tds_pct: Optional[float] = Field(None, ge=0.0, le=100.0)
    form_15cb_ca_name: Optional[str] = None
    form_15cb_udin: Optional[str] = None
    form_15cb_cert_date: Optional[date] = None
    form_15ca_ack_number: Optional[str] = None
    form_15ca_filing_date: Optional[date] = None
    ad_bank_name: Optional[str] = None
    ad_bank_branch: Optional[str] = None
    remittance_currency: Optional[str] = None
    remittance_amount_fc: Optional[float] = Field(None, ge=0.0)
    remittance_fx_rate: Optional[float] = Field(None, ge=0.0)
    notes: Optional[str] = None


class CapitalGainsComputeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    acquisition_date: date
    sale_date: date
    acquisition_cost: float = Field(..., gt=0.0)
    projected_sale_price: float = Field(..., gt=0.0)
    currency: str = Field(default="INR")
    applicable_tax_rate_pct: Optional[float] = Field(None, ge=0.0, le=100.0)
    improvement_costs: Optional[float] = Field(default=0.0, ge=0.0)
    transfer_expenses: Optional[float] = Field(default=0.0, ge=0.0)


class CapitalGainsComputeResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    holding_period_months: int
    is_long_term: bool
    net_sale_consideration: float
    total_cost_of_acquisition: float
    estimated_capital_gain: float
    applicable_tax_rate_pct: float
    estimated_cgt_amount: float
    section_195_tds_pct: float
    estimated_section_195_tds_amount: float
    currency: str
    fema_repatriation_eligible: bool
    tax_rule_notice: str
    disclaimer: str = STATUTORY_HONESTY_DISCLAIMER


class RepatriationDeskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    property_id: str
    owner_id: str
    status: str
    currency: str
    acquisition_date: Optional[date] = None
    acquisition_cost: float
    sale_date: Optional[date] = None
    projected_sale_price: float
    holding_period_months: int
    is_long_term: bool
    estimated_capital_gain: float
    applicable_tax_rate_pct: float
    estimated_cgt_amount: float
    section_195_tds_pct: float
    form_15cb_ca_name: Optional[str] = None
    form_15cb_udin: Optional[str] = None
    form_15cb_cert_date: Optional[date] = None
    form_15ca_ack_number: Optional[str] = None
    form_15ca_filing_date: Optional[date] = None
    ad_bank_name: Optional[str] = None
    ad_bank_branch: Optional[str] = None
    remittance_currency: str
    remittance_amount_fc: float
    remittance_fx_rate: float
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    disclaimer: str = STATUTORY_HONESTY_DISCLAIMER
