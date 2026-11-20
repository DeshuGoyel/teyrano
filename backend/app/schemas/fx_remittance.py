"""Pydantic schemas for Cross-Border FX Remittance & Escrow Margin Planner (Slice S41)."""
from typing import List, Optional
from pydantic import BaseModel, Field


class FxRemittanceRequest(BaseModel):
    source_currency: str = Field(..., description="Currency the buyer is wiring from (e.g. USD, AED, GBP, EUR, SGD)")
    target_currency: str = Field(..., description="Currency the property consideration is denominated in (e.g. INR, AED, USD)")
    target_amount: float = Field(..., gt=0, description="Total property consideration or deposit milestone needed in target currency")
    buyer_residency_country: Optional[str] = Field(default="AE", description="Country of tax residency for buyer")
    property_country: Optional[str] = Field(default="IN", description="Country where property is located")


class ComplianceItem(BaseModel):
    title: str = Field(..., description="Rule or compliance title")
    category: str = Field(..., description="fema_rbi | tax_tds | repatriation | escrow_aml")
    requirement: str = Field(..., description="What the buyer must fulfill")
    action_required: str = Field(..., description="Exact operational action")
    statutory_reference: str = Field(..., description="Statutory law/circular reference (e.g. FEMA 1999, Section 195 ITA)")


class RemittanceScenario(BaseModel):
    channel_name: str = Field(..., description="Channel name: Traditional Commercial Bank vs Institutional FX Desk")
    exchange_rate_applied: float = Field(..., description="Applied conversion rate (source to target)")
    estimated_fx_margin_pct: float = Field(..., description="Markup spread over mid-market rate (%)")
    estimated_wire_fee_source_curr: float = Field(..., description="Fixed SWIFT/outward wire fee in source currency")
    total_source_currency_required: float = Field(..., description="Total source currency units required to land target amount")
    effective_rate: float = Field(..., description="Effective all-in rate including wire fees")
    estimated_hidden_markup_amount: float = Field(..., description="Estimated excess markup paid in source currency")


class FxRemittanceResponse(BaseModel):
    source_currency: str = Field(..., description="Source currency code")
    target_currency: str = Field(..., description="Target currency code")
    target_amount: float = Field(..., description="Target amount required in property currency")
    mid_market_rate: float = Field(..., description="Interbank mid-market exchange rate (1 source = X target)")
    rate_direction_summary: str = Field(..., description="Human-readable rate descriptor (e.g. 1 AED = 22.68 INR)")
    traditional_bank_scenario: RemittanceScenario = Field(..., description="Estimated cost via standard retail banking")
    institutional_desk_scenario: RemittanceScenario = Field(..., description="Estimated cost via institutional partner desk")
    estimated_savings_source_curr: float = Field(..., description="Net buyer savings in source currency")
    estimated_savings_target_curr: float = Field(..., description="Net buyer savings in target currency")
    savings_percentage: float = Field(..., description="Savings as a percentage of total remittance costs")
    compliance_checklist: List[ComplianceItem] = Field(default_factory=list, description="Statutory compliance and repatriation guide")
    statutory_disclaimer: str = Field(..., description="Legal and financial disclaimer")
    non_custodial_escrow_notice: str = Field(..., description="Mandatory AGENTS.md non-custodial licensed escrow disclosure")
