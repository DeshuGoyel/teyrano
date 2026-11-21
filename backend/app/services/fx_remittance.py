"""Domain service for Cross-Border FX Remittance calculations and compliance rules (Slice S41)."""
from typing import List
from app.services.fx import usd_multiplier
from app.schemas.fx_remittance import (
    FxRemittanceRequest,
    FxRemittanceResponse,
    RemittanceScenario,
    ComplianceItem,
)


def calculate_fx_remittance_plan(req: FxRemittanceRequest) -> FxRemittanceResponse:
    """Calculate cross-border wire cost scenarios, spreads, and compliance checklist."""
    source = req.source_currency.strip().upper()
    target = req.target_currency.strip().upper()
    target_amount = float(req.target_amount)

    # Calculate mid-market cross rate (1 source unit = X target units)
    source_to_usd = usd_multiplier(source)
    target_to_usd = usd_multiplier(target)

    if target_to_usd > 0:
        mid_market_rate = source_to_usd / target_to_usd
    else:
        mid_market_rate = 1.0

    # Human-readable summary
    rate_direction_summary = f"1 {source} = {mid_market_rate:.4f} {target} (Mid-market interbank rate)"

    # Fixed wire fee in source currency (~$35 USD equivalent)
    if source_to_usd > 0:
        wire_fee_source = round(35.0 / source_to_usd, 2)
    else:
        wire_fee_source = 35.0

    # Scenario 1: Traditional Commercial Bank (approx 2.8% FX markup + wire fee)
    bank_margin_pct = 2.8
    bank_rate = mid_market_rate * (1.0 - (bank_margin_pct / 100.0))
    bank_source_raw = target_amount / bank_rate if bank_rate > 0 else target_amount
    bank_total_source = round(bank_source_raw + wire_fee_source, 2)
    bank_effective_rate = round(target_amount / bank_total_source, 4) if bank_total_source > 0 else bank_rate
    
    # Ideal mid-market source amount without fee
    ideal_source = target_amount / mid_market_rate if mid_market_rate > 0 else target_amount
    bank_hidden_markup = round(bank_total_source - ideal_source, 2)

    bank_scenario = RemittanceScenario(
        channel_name="Traditional Commercial Bank Wire",
        exchange_rate_applied=round(bank_rate, 4),
        estimated_fx_margin_pct=bank_margin_pct,
        estimated_wire_fee_source_curr=wire_fee_source,
        total_source_currency_required=bank_total_source,
        effective_rate=bank_effective_rate,
        estimated_hidden_markup_amount=bank_hidden_markup,
    )

    # Scenario 2: Institutional Partner Desk (0.5% transparent FX margin, 0 wire fee)
    desk_margin_pct = 0.5
    desk_rate = mid_market_rate * (1.0 - (desk_margin_pct / 100.0))
    desk_source_raw = target_amount / desk_rate if desk_rate > 0 else target_amount
    desk_total_source = round(desk_source_raw, 2)
    desk_effective_rate = round(target_amount / desk_total_source, 4) if desk_total_source > 0 else desk_rate
    desk_hidden_markup = round(desk_total_source - ideal_source, 2)

    desk_scenario = RemittanceScenario(
        channel_name="Institutional Partner Desk (Transparent Spread)",
        exchange_rate_applied=round(desk_rate, 4),
        estimated_fx_margin_pct=desk_margin_pct,
        estimated_wire_fee_source_curr=0.0,
        total_source_currency_required=desk_total_source,
        effective_rate=desk_effective_rate,
        estimated_hidden_markup_amount=desk_hidden_markup,
    )

    # Net Savings
    savings_source = max(0.0, round(bank_total_source - desk_total_source, 2))
    savings_target = round(savings_source * mid_market_rate, 2)
    savings_pct = round((savings_source / bank_total_source) * 100.0, 2) if bank_total_source > 0 else 0.0

    # Build statutory compliance checklist
    checklist = _build_compliance_checklist(
        property_country=(req.property_country or "IN").upper(),
        buyer_residency=(req.buyer_residency_country or "AE").upper(),
    )

    return FxRemittanceResponse(
        source_currency=source,
        target_currency=target,
        target_amount=target_amount,
        mid_market_rate=round(mid_market_rate, 4),
        rate_direction_summary=rate_direction_summary,
        traditional_bank_scenario=bank_scenario,
        institutional_desk_scenario=desk_scenario,
        estimated_savings_source_curr=savings_source,
        estimated_savings_target_curr=savings_target,
        savings_percentage=savings_pct,
        compliance_checklist=checklist,
        statutory_disclaimer=(
            "Estimate — exchange rates and bank markups fluctuate in real time. "
            "Verify binding execution quotes with your authorised banking or payment partner before booking an international wire."
        ),
        non_custodial_escrow_notice=(
            "Teyrano is a technology platform, NOT a broker or bank, and NEVER holds customer funds. "
            "All cross-border property deposits must flow directly to the licensed destination escrow account or regulated title trust."
        ),
    )


def _build_compliance_checklist(property_country: str, buyer_residency: str) -> List[ComplianceItem]:
    """Return jurisdictional regulatory checklist for cross-border real estate payments."""
    items: List[ComplianceItem] = []

    if property_country == "IN":
        items.append(
            ComplianceItem(
                title="FEMA Inward Remittance & FIRC Certificate",
                category="fema_rbi",
                requirement="Inward funds must be routed through official banking channels via NRE/NRO accounts or direct SWIFT wire.",
                action_required="Request a Foreign Inward Remittance Certificate (FIRC) or inward advice from the receiving bank to prove clean capital source.",
                statutory_reference="Foreign Exchange Management Act (FEMA 1999) / RBI Master Direction",
            )
        )
        items.append(
            ComplianceItem(
                title="Section 195 TDS on Property Purchase from NRI Seller",
                category="tax_tds",
                requirement="If purchasing from a Non-Resident Indian seller, buyer must deduct TDS at 20% (plus surcharge and cess) on capital gains or gross value.",
                action_required="Obtain seller's TAN and verify whether seller has a Lower Deduction Certificate (Form 13) from the Indian Income Tax Department.",
                statutory_reference="Section 195 / Section 194-IA of Indian Income Tax Act 1961",
            )
        )
        items.append(
            ComplianceItem(
                title="Capital Repatriation Guarantee (NRE vs NRO)",
                category="repatriation",
                requirement="Principal remittance made through NRE account is fully repatriable abroad at any future resale.",
                action_required="Maintain SWIFT copy and bank confirmation to ensure effortless future repatriation under the USD 1,000,000 annual NRO remittance scheme (Form 15CA/15CB).",
                statutory_reference="RBI Remittance of Assets Regulations / Form 15CA & 15CB",
            )
        )
    elif property_country == "AE":
        items.append(
            ComplianceItem(
                title="DLD Escrow Account Direct Deposit",
                category="escrow_aml",
                requirement="All purchase payments for under-construction or resale transactions must be wired directly to the project's DLD escrow account or licensed conveyancer trust.",
                action_required="Confirm official DLD/RERA Escrow IBAN matching the project name before releasing any international wire.",
                statutory_reference="Dubai Law No. (8) of 2007 Concerning Escrow Accounts for Real Estate",
            )
        )
        items.append(
            ComplianceItem(
                title="AML Source of Funds & SWIFT MT103",
                category="escrow_aml",
                requirement="UAE Central Bank requires clean source of funds documentation for transactions exceeding AED 55,000.",
                action_required="Provide bank statements and SWIFT MT103 wire receipt to title conveyancing partner.",
                statutory_reference="UAE Federal Decree-Law No. (20) of 2018 on Anti-Money Laundering",
            )
        )
        items.append(
            ComplianceItem(
                title="0% Capital Gains Repatriation",
                category="repatriation",
                requirement="UAE imposes 0% capital gains tax and zero foreign exchange restrictions on outward capital movement.",
                action_required="Proceeds from resale or rental yields can be freely repatriated to your home jurisdiction without UAE tax withholding.",
                statutory_reference="UAE Corporate & Personal Tax Federal Decree Regulations",
            )
        )
    else:
        items.append(
            ComplianceItem(
                title="International Wire Anti-Money Laundering Verification",
                category="escrow_aml",
                requirement="Cross-border funds must originate from the verified buyer's own personal or legal corporate account.",
                action_required="Obtain SWIFT MT103 confirmation and verify licensed escrow beneficiary.",
                statutory_reference="FATF Cross-Border Real Estate Guidelines",
            )
        )

    return items
