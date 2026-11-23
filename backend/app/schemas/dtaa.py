"""Slice S51: Cross-Border Tax Treaty (DTAA) & Foreign Tax Credit (FTC) Optimizer Schemas"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field

STATUTORY_DTAA_DISCLAIMER = (
    "Teyrano tax treaty optimization provides reference legal calculations and treaty article mappings, "
    "not chartered accountancy certification or statutory tax filing. Formal relief claims require a valid "
    "Tax Residency Certificate (TRC) and Form 10F submitted to an Authorized Dealer bank or the governing revenue authority."
)


class DTAAComputeRequest(BaseModel):
    buyer_country: str = Field(..., description="Country code of buyer tax residency, e.g. AE, US, GB")
    property_country: str = Field("IN", description="Country code of real estate asset, e.g. IN, AE, GB")
    gross_gain_or_income: float = Field(..., ge=0, description="Gross gain or rental income amount")
    currency: str = Field("INR", description="Currency of income")


class DTAAReliefUpdateRequest(BaseModel):
    status: Optional[str] = None
    buyer_country: Optional[str] = None
    property_country: Optional[str] = None
    trc_reference_no: Optional[str] = None
    trc_valid_until: Optional[str] = None
    form_10f_acknowledged: Optional[bool] = None
    challan_reference_no: Optional[str] = None
    challan_amount: Optional[float] = None
    challan_date: Optional[str] = None
    statutory_notes: Optional[str] = None


class DTAAReliefResponse(BaseModel):
    id: str
    deal_room_id: str
    property_id: str
    buyer_country: str
    property_country: str
    treaty_name: str
    applicable_article: str
    status: str
    domestic_tax_rate_pct: float
    treaty_tax_rate_pct: float
    effective_withholding_rate_pct: float
    foreign_tax_credit_eligible: bool
    ftc_reporting_form: str
    trc_reference_no: Optional[str] = None
    trc_valid_until: Optional[str] = None
    form_10f_acknowledged: bool
    tax_sparing_clause_active: bool
    challan_reference_no: Optional[str] = None
    challan_amount: Optional[float] = None
    challan_date: Optional[str] = None
    statutory_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    statutory_disclaimer: str = Field(default=STATUTORY_DTAA_DISCLAIMER)

    model_config = ConfigDict(from_attributes=True)


class StatutoryChallanItem(BaseModel):
    field_code: str
    field_name: str
    field_value: str
    guidance_note: str


class StatutoryChallanPackResponse(BaseModel):
    deal_room_id: str
    property_id: str
    challan_type: str  # e.g. "Form 15CA Part C & Form 15CB UDIN Certification Pack"
    statutory_form_number: str
    applicable_section: str
    remitter_jurisdiction: str
    beneficiary_jurisdiction: str
    schedule_fields: List[StatutoryChallanItem]
    ad_bank_remittance_mandate: str
    udin_validation_checklist: List[str]
    generated_at: datetime
    statutory_disclaimer: str = Field(default=STATUTORY_DTAA_DISCLAIMER)
