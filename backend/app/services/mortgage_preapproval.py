import uuid
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.mortgage_preapproval import MortgagePreApprovalRecord
from app.models.deal import DealRoom
from app.schemas.mortgage_preapproval import (
    CalculateMortgageEligibilityRequest,
    UpdateMortgageStatusRequest,
)
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


def _calculate_underwriting(
    jurisdiction: str,
    annual_income_usd: float,
    existing_emi_usd: float,
    property_value_usd: float,
    requested_loan_amount_usd: float,
    tenor_months: int,
) -> dict:
    monthly_income = annual_income_usd / 12.0
    # For NRI / Expat cross-border, max LTV is typically 70% in India / UAE
    max_ltv_pct = 70.0 if jurisdiction in ("in", "ae") else 75.0
    ltv_loan_cap = property_value_usd * (max_ltv_pct / 100.0)

    # Max allowable FOIR (Fixed Obligation to Income Ratio) is 50%
    max_allowable_emi = (monthly_income * 0.50) - existing_emi_usd
    if max_allowable_emi < 0:
        max_allowable_emi = 0.0

    interest_rate_pct = 8.45 if jurisdiction == "in" else 4.75
    monthly_rate = (interest_rate_pct / 100.0) / 12.0

    # Loan formula: P = EMI * ((1+r)^n - 1) / (r * (1+r)^n)
    if monthly_rate > 0 and tenor_months > 0 and max_allowable_emi > 0:
        factor = ((1 + monthly_rate) ** tenor_months - 1) / (monthly_rate * ((1 + monthly_rate) ** tenor_months))
        foir_loan_cap = max_allowable_emi * factor
    else:
        foir_loan_cap = 0.0

    max_eligible_loan = round(min(ltv_loan_cap, foir_loan_cap), 2)
    indicative_ltv = round((requested_loan_amount_usd / property_value_usd) * 100.0, 2) if property_value_usd > 0 else 0.0

    # Calculate actual proposed EMI for requested loan
    if monthly_rate > 0 and tenor_months > 0 and requested_loan_amount_usd > 0:
        factor_req = (monthly_rate * ((1 + monthly_rate) ** tenor_months)) / (((1 + monthly_rate) ** tenor_months) - 1)
        projected_emi = requested_loan_amount_usd * factor_req
    else:
        projected_emi = 0.0

    total_projected_obligations = existing_emi_usd + projected_emi
    foir_pct = round((total_projected_obligations / monthly_income) * 100.0, 2) if monthly_income > 0 else 100.0

    partner_bank = "ICICI NRI Home Finance & Emirates NBD" if jurisdiction in ("in", "ae") else "Standard Chartered Expat Desk"

    return {
        "max_eligible_loan_amount_usd": max_eligible_loan,
        "indicative_ltv_pct": indicative_ltv,
        "foir_pct": foir_pct,
        "indicative_interest_rate_pct": interest_rate_pct,
        "partner_bank_name": partner_bank,
    }


async def get_or_create_mortgage_preapproval(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> MortgagePreApprovalRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    stmt = select(MortgagePreApprovalRecord).where(MortgagePreApprovalRecord.deal_room_id == deal_room_id)
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()

    if not record:
        prop_val = float(room.agreed_price) if room.agreed_price and room.agreed_price > 0 else 500000.0
        req_loan = round(prop_val * 0.70, 2)
        calc = _calculate_underwriting("in", 120000.0, 1500.0, prop_val, req_loan, 240)

        record = MortgagePreApprovalRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            buyer_id=room.buyer_id,
            jurisdiction="in",
            employment_type="expat_nri",
            annual_income_usd=120000.0,
            existing_emi_usd=1500.0,
            property_value_usd=prop_val,
            requested_loan_amount_usd=req_loan,
            max_eligible_loan_amount_usd=calc["max_eligible_loan_amount_usd"],
            indicative_ltv_pct=calc["indicative_ltv_pct"],
            foir_pct=calc["foir_pct"],
            indicative_interest_rate_pct=calc["indicative_interest_rate_pct"],
            eligible_tenor_months=240,
            pre_approval_status="indicative_eligible",
            partner_bank_name=calc["partner_bank_name"],
            dossier_reference=f"DOSSIER-MORTGAGE-{deal_room_id[:8].upper()}",
            notes="Indicative pre-approval underwriting calculated against cross-border NRI credit guidelines.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="MORTGAGE_PREAPPROVAL_CREATED",
            entity=f"deal_room:{deal_room_id}",
            metadata_info={"record_id": record.id, "max_eligible": record.max_eligible_loan_amount_usd},
        )

    return record


async def calculate_mortgage_eligibility(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: CalculateMortgageEligibilityRequest,
) -> MortgagePreApprovalRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_mortgage_preapproval(db, deal_room_id, user_id)

    calc = _calculate_underwriting(
        jurisdiction=payload.jurisdiction,
        annual_income_usd=payload.annual_income_usd,
        existing_emi_usd=payload.existing_emi_usd,
        property_value_usd=payload.property_value_usd,
        requested_loan_amount_usd=payload.requested_loan_amount_usd,
        tenor_months=payload.eligible_tenor_months,
    )

    record.jurisdiction = payload.jurisdiction
    record.employment_type = payload.employment_type
    record.annual_income_usd = payload.annual_income_usd
    record.existing_emi_usd = payload.existing_emi_usd
    record.property_value_usd = payload.property_value_usd
    record.requested_loan_amount_usd = payload.requested_loan_amount_usd
    record.eligible_tenor_months = payload.eligible_tenor_months

    record.max_eligible_loan_amount_usd = calc["max_eligible_loan_amount_usd"]
    record.indicative_ltv_pct = calc["indicative_ltv_pct"]
    record.foir_pct = calc["foir_pct"]
    record.indicative_interest_rate_pct = calc["indicative_interest_rate_pct"]
    record.partner_bank_name = calc["partner_bank_name"]
    record.pre_approval_status = "indicative_eligible" if calc["max_eligible_loan_amount_usd"] >= payload.requested_loan_amount_usd else "review_required"

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="MORTGAGE_PREAPPROVAL_RECALCULATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={
            "record_id": record.id,
            "requested": payload.requested_loan_amount_usd,
            "max_eligible": record.max_eligible_loan_amount_usd,
            "foir_pct": record.foir_pct,
        },
    )

    return record


async def update_mortgage_preapproval_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: UpdateMortgageStatusRequest,
) -> MortgagePreApprovalRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_mortgage_preapproval(db, deal_room_id, user_id)

    record.pre_approval_status = payload.pre_approval_status
    if payload.partner_bank_name:
        record.partner_bank_name = payload.partner_bank_name
    if payload.notes:
        record.notes = payload.notes

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="MORTGAGE_PREAPPROVAL_STATUS_UPDATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={"record_id": record.id, "status": record.pre_approval_status, "bank": record.partner_bank_name},
    )

    return record
