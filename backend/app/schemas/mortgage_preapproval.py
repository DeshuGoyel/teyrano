from typing import Optional
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class CalculateMortgageEligibilityRequest(BaseModel):
    jurisdiction: str = Field(default="in", description="in, ae, us, uk")
    employment_type: str = Field(default="expat_nri", description="salaried, self_employed, expat_nri")
    annual_income_usd: float = Field(default=120000.0, ge=1000.0)
    existing_emi_usd: float = Field(default=1500.0, ge=0.0)
    property_value_usd: float = Field(default=500000.0, ge=1000.0)
    requested_loan_amount_usd: float = Field(default=350000.0, ge=1000.0)
    eligible_tenor_months: int = Field(default=240, ge=12, le=360)


class UpdateMortgageStatusRequest(BaseModel):
    pre_approval_status: str = Field(..., description="draft, indicative_eligible, submitted_to_bank, in_review, pre_approved, declined")
    partner_bank_name: Optional[str] = None
    notes: Optional[str] = None


class MortgagePreApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    buyer_id: str
    jurisdiction: str
    employment_type: str
    annual_income_usd: float
    existing_emi_usd: float
    property_value_usd: float
    requested_loan_amount_usd: float
    max_eligible_loan_amount_usd: float
    indicative_ltv_pct: float
    foir_pct: float
    indicative_interest_rate_pct: float
    eligible_tenor_months: int
    pre_approval_status: str
    partner_bank_name: str
    dossier_reference: str
    notes: str
    disclaimer: str = (
        "Indicative underwriting estimate only. Teyrano is a technology platform, NOT a mortgage lender or broker. "
        "Formal loan sanction is subject to independent bank credit appraisal and statutory verification."
    )
    created_at: datetime
    updated_at: datetime
