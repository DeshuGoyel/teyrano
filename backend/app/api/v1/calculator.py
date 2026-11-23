"""Rent vs Buy Calculator API endpoint.

Provides a mathematically rigorous, buyer-input-driven financial comparison between
purchasing a home and renting, with strict fail-closed statutory tax estimation.
If statutory transfer taxes/fees for the requested jurisdiction are unverified,
the calculator refuses to invent numbers and explicitly flags statutory costs as unverified.
"""
from typing import List, Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.services.country_packs import build_all_in_cost, resolve_pack_async, UnsupportedChargeRules
from app.schemas.financial_schedules import (
    PaymentScheduleRequest,
    PaymentScheduleResponse,
    PriceBenchmarkRequest,
    PriceBenchmarkResponse,
)
from app.schemas.fx_remittance import (
    FxRemittanceRequest,
    FxRemittanceResponse,
)
from app.services.financial_schedules import (
    calculate_payment_schedule,
    compute_price_benchmark,
)
from app.services.fx_remittance import (
    calculate_fx_remittance_plan,
)

router = APIRouter(prefix="/calculator", tags=["Calculators"])


class RentVsBuyRequest(BaseModel):
    property_price: float = Field(..., gt=0, description="Purchase price of the property")
    monthly_rent: float = Field(..., gt=0, description="Current or expected monthly rent for comparable home")
    down_payment_pct: float = Field(default=20.0, ge=5.0, le=90.0, description="Down payment percentage")
    loan_interest_pct: float = Field(default=8.5, ge=1.0, le=25.0, description="Annual home loan interest rate %")
    loan_tenure_years: int = Field(default=20, ge=1, le=35, description="Loan tenure in years")
    annual_maintenance_pct: float = Field(default=1.0, ge=0.0, le=10.0, description="Annual maintenance/society fee %")
    country_code: str = Field(default="IN", max_length=5, description="ISO country code (e.g. IN, AE, GB)")
    state_code: Optional[str] = Field(default="MH", max_length=10, description="State/province code if applicable")
    expected_stay_years: int = Field(default=7, ge=1, le=40, description="Planned stay or horizon duration in years")
    annual_rent_inflation_pct: float = Field(default=5.0, ge=0.0, le=20.0, description="Expected annual rent escalation %")
    annual_property_appreciation_pct: float = Field(default=6.0, ge=0.0, le=25.0, description="Expected annual home appreciation %")


class RentVsBuyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    monthly_emi: float
    monthly_maintenance: float
    initial_down_payment: float
    acquisition_statutory_costs: Optional[float] = None
    statutory_tax_verified: bool
    statutory_tax_caveat: str
    total_initial_buy_cost: float
    first_year_monthly_buy_outflow: float
    first_year_monthly_rent_outflow: float
    total_buy_outflow_over_horizon: float
    total_rent_outflow_over_horizon: float
    estimated_property_value_at_horizon: float
    estimated_loan_balance_at_horizon: float
    net_equity_at_horizon: float
    net_benefit_buying: float
    breakeven_years: Optional[int]
    verdict: str
    provenance: List[str]


def calculate_emi(principal: float, annual_rate_pct: float, tenure_years: int) -> float:
    if principal <= 0:
        return 0.0
    monthly_rate = (annual_rate_pct / 100.0) / 12.0
    num_months = tenure_years * 12
    if monthly_rate == 0:
        return principal / num_months
    emi = principal * monthly_rate * ((1 + monthly_rate) ** num_months) / (((1 + monthly_rate) ** num_months) - 1)
    return round(emi, 2)


def calculate_remaining_balance(principal: float, annual_rate_pct: float, tenure_years: int, elapsed_years: int) -> float:
    if elapsed_years >= tenure_years:
        return 0.0
    monthly_rate = (annual_rate_pct / 100.0) / 12.0
    total_months = tenure_years * 12
    elapsed_months = elapsed_years * 12
    if monthly_rate == 0:
        return max(0.0, principal * (1 - elapsed_months / total_months))
    num = ((1 + monthly_rate) ** total_months) - ((1 + monthly_rate) ** elapsed_months)
    den = ((1 + monthly_rate) ** total_months) - 1
    return round(max(0.0, principal * (num / den)), 2)


@router.post("/rent-vs-buy", response_model=RentVsBuyResponse)
async def compute_rent_vs_buy(
    payload: RentVsBuyRequest,
    db: AsyncSession = Depends(get_db),
) -> RentVsBuyResponse:
    country = payload.country_code.upper().strip()
    price = payload.property_price
    rent = payload.monthly_rent

    down_payment = round(price * (payload.down_payment_pct / 100.0), 2)
    loan_principal = round(price - down_payment, 2)
    monthly_emi = calculate_emi(loan_principal, payload.loan_interest_pct, payload.loan_tenure_years)
    monthly_maint = round((price * (payload.annual_maintenance_pct / 100.0)) / 12.0, 2)

    # Statutory acquisition costs (Fail-closed check).
    # The pack resolver is the single source of truth for "verified": a country
    # is verified only if an active rule (DB row, else reference pack) resolves.
    # The old hardcoded VERIFIED_TAX_COUNTRIES set claimed AE/GB were verified
    # while the pack service rejected them — removed (S06).
    statutory_costs: Optional[float] = None
    tax_verified = False
    provenance = ["Input parameters provided by buyer"]

    try:
        pack = await resolve_pack_async(db, country_code=country, state_code=payload.state_code)
        cost_breakdown = build_all_in_cost(
            price=price,
            pack=pack,
            stage="ready",
        )
        statutory_costs = round(
            cost_breakdown.get("stamp_duty", 0.0)
            + cost_breakdown.get("registration_fee", 0.0)
            + cost_breakdown.get("legal_fees", 0.0),
            2,
        )
        tax_verified = True
        tax_caveat = f"Sourced from verified {pack.country_code} ({pack.state_code or 'national'}) reference statutory schedule: stamp duty {pack.stamp_duty_rate*100:.1f}%, legal and registration caps applied."
        provenance.extend(cost_breakdown.get("breakdown_notes", []))
    except UnsupportedChargeRules:
        statutory_costs = None
        tax_verified = False
        tax_caveat = f"Statutory stamp duty and transfer charges are unverified for country code '{country}'. Estimate fail-closed: statutory transfer charges excluded from initial total. Verify with local registrar or licensed conveyancer."

    total_initial_buy = round(down_payment + (statutory_costs or 0.0), 2)
    first_year_buy_monthly = round(monthly_emi + monthly_maint, 2)
    first_year_rent_monthly = round(rent, 2)

    # Multi-year accumulation over horizon
    horizon = payload.expected_stay_years
    total_buy_cash_outflow = total_initial_buy
    total_rent_cash_outflow = 0.0

    current_rent = rent
    for yr in range(1, horizon + 1):
        # Buy: 12 months EMI + maintenance
        total_buy_cash_outflow += (monthly_emi + monthly_maint) * 12.0
        # Rent: 12 months rent with annual escalation
        total_rent_cash_outflow += current_rent * 12.0
        current_rent *= (1 + payload.annual_rent_inflation_pct / 100.0)

    # Future property value and remaining mortgage balance
    appreciation_factor = (1 + payload.annual_property_appreciation_pct / 100.0) ** horizon
    estimated_future_value = round(price * appreciation_factor, 2)
    loan_balance_horizon = calculate_remaining_balance(
        loan_principal, payload.loan_interest_pct, payload.loan_tenure_years, horizon
    )
    net_equity = round(estimated_future_value - loan_balance_horizon, 2)

    # Net wealth benefit of buying vs renting:
    # (Net Equity - Total Buy Cash Outflow) - (- Total Rent Cash Outflow)
    # = Net Equity - Total Buy Cash Outflow + Total Rent Cash Outflow
    net_benefit = round((net_equity - total_buy_cash_outflow) + total_rent_cash_outflow, 2)

    # Calculate breakeven year
    breakeven: Optional[int] = None
    sim_rent = rent
    sim_buy_outflow = total_initial_buy
    sim_rent_outflow = 0.0
    for y in range(1, payload.loan_tenure_years + 1):
        sim_buy_outflow += (monthly_emi + monthly_maint) * 12.0
        sim_rent_outflow += sim_rent * 12.0
        sim_rent *= (1 + payload.annual_rent_inflation_pct / 100.0)
        fut_val = price * ((1 + payload.annual_property_appreciation_pct / 100.0) ** y)
        rem_loan = calculate_remaining_balance(loan_principal, payload.loan_interest_pct, payload.loan_tenure_years, y)
        cur_equity = fut_val - rem_loan
        if (cur_equity - sim_buy_outflow + sim_rent_outflow) >= 0:
            breakeven = y
            break

    if net_benefit > 0:
        verdict = f"Buying provides an estimated net financial advantage of {net_benefit:,.0f} over a {horizon}-year horizon, with breakeven at ~{breakeven or 'N/A'} years."
    else:
        verdict = f"Renting is more cost-effective over a {horizon}-year stay by {-net_benefit:,.0f}. Buying would require a longer hold period to break even."

    return RentVsBuyResponse(
        monthly_emi=monthly_emi,
        monthly_maintenance=monthly_maint,
        initial_down_payment=down_payment,
        acquisition_statutory_costs=statutory_costs,
        statutory_tax_verified=tax_verified,
        statutory_tax_caveat=tax_caveat,
        total_initial_buy_cost=total_initial_buy,
        first_year_monthly_buy_outflow=first_year_buy_monthly,
        first_year_monthly_rent_outflow=first_year_rent_monthly,
        total_buy_outflow_over_horizon=round(total_buy_cash_outflow, 2),
        total_rent_outflow_over_horizon=round(total_rent_cash_outflow, 2),
        estimated_property_value_at_horizon=estimated_future_value,
        estimated_loan_balance_at_horizon=loan_balance_horizon,
        net_equity_at_horizon=net_equity,
        net_benefit_buying=net_benefit,
        breakeven_years=breakeven,
        verdict=verdict,
        provenance=provenance,
    )


@router.post("/payment-schedule", response_model=PaymentScheduleResponse)
async def get_payment_schedule(payload: PaymentScheduleRequest) -> PaymentScheduleResponse:
    """Generate construction-linked or milestone payment schedule."""
    return calculate_payment_schedule(payload)


@router.post("/price-benchmark", response_model=PriceBenchmarkResponse)
async def get_price_benchmark(payload: PriceBenchmarkRequest) -> PriceBenchmarkResponse:
    """Compare asking rate against official submarket registered median."""
    return compute_price_benchmark(payload)


@router.post("/fx-remittance-plan", response_model=FxRemittanceResponse)
async def get_fx_remittance_plan(payload: FxRemittanceRequest) -> FxRemittanceResponse:
    """Calculate cross-border remittance costs, bank spreads, and statutory compliance guide."""
    return calculate_fx_remittance_plan(payload)

