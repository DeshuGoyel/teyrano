from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator

MORTGAGE_REFI_DISCLAIMER = (
    "Estimate — verify before paying. Equity-release figures are arithmetic from the "
    "amounts you enter, not a lender offer. LTV and interest-rate values must be cited "
    "to a lender or product; Teyrano does not supply them."
)


class MortgageRefinancingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    currency: str
    existing_loan_balance: Optional[Decimal] = None
    current_property_valuation: Optional[Decimal] = None
    maximum_ltv_pct: Optional[Decimal] = None
    ltv_source_citation: Optional[str] = None
    refinance_offer_bank: Optional[str] = None
    tenor_years: Optional[str] = None
    interest_rate_pct: Optional[Decimal] = None
    rate_source_citation: Optional[str] = None
    refinance_status: str
    notes: Optional[str] = None
    eligible_equity_release: Optional[Decimal] = None
    disclaimer: str = MORTGAGE_REFI_DISCLAIMER
    created_at: datetime
    updated_at: datetime


class UpdateMortgageRefinancingRequest(BaseModel):
    currency: Optional[str] = Field(None, min_length=3, max_length=3)
    existing_loan_balance: Optional[Decimal] = Field(None, ge=0)
    current_property_valuation: Optional[Decimal] = Field(None, ge=0)
    maximum_ltv_pct: Optional[Decimal] = Field(None, ge=0, le=100)
    ltv_source_citation: Optional[str] = Field(None, max_length=500)
    refinance_offer_bank: Optional[str] = Field(None, max_length=200)
    tenor_years: Optional[str] = Field(None, max_length=20)
    interest_rate_pct: Optional[Decimal] = Field(None, ge=0, le=100)
    rate_source_citation: Optional[str] = Field(None, max_length=500)
    refinance_status: Optional[str] = Field(
        None, description="not_started, exploring, offer_received, in_progress, completed, abandoned"
    )
    notes: Optional[str] = Field(None, max_length=1000)

    @model_validator(mode="after")
    def cited_figures_need_citations(self):
        if self.maximum_ltv_pct is not None and not self.ltv_source_citation:
            raise ValueError(
                "maximum_ltv_pct must include ltv_source_citation naming the lender or product. "
                "Teyrano does not supply LTV limits."
            )
        if self.interest_rate_pct is not None and not self.rate_source_citation:
            raise ValueError(
                "interest_rate_pct must include rate_source_citation naming the lender or product. "
                "Teyrano does not supply interest rates."
            )
        return self
