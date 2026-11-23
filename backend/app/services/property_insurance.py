import uuid
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.property_insurance import PropertyInsurancePolicyRecord
from app.models.deal import DealRoom
from app.schemas.property_insurance import (
    CalculateInsurancePremiumRequest,
    UpdateInsurancePolicyRequest,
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


def _calculate_indicative_premium(
    policy_type: str,
    coverage_amount_usd: float,
    deductible_amount_usd: float,
    title_defect: bool,
    natural_hazard: bool,
    landlord_liability: bool,
) -> dict:
    rates = {
        "title_indemnity": 0.0012,
        "fire_hazard": 0.0010,
        "landlord_liability": 0.0006,
        "comprehensive_package": 0.0017,
    }
    base_rate = rates.get(policy_type, 0.0017)
    base_premium = coverage_amount_usd * base_rate

    # Deductible adjustment
    if deductible_amount_usd >= 2500.0:
        base_premium *= 0.90
    elif deductible_amount_usd <= 1000.0:
        base_premium *= 1.05

    # Specific rider add-ons if not already comprehensive
    if policy_type != "comprehensive_package":
        if title_defect and policy_type != "title_indemnity":
            base_premium += coverage_amount_usd * 0.0004
        if natural_hazard and policy_type != "fire_hazard":
            base_premium += coverage_amount_usd * 0.0003
        if landlord_liability and policy_type != "landlord_liability":
            base_premium += coverage_amount_usd * 0.0002

    annual_premium = round(max(base_premium, 250.0), 2)
    underwriter = "First American Title & Casualty" if policy_type == "title_indemnity" else "AXA Gulf / Zurich Partner Underwriting"

    return {
        "annual_premium_usd": annual_premium,
        "underwriter_name": underwriter,
    }


async def get_or_create_insurance_policy(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> PropertyInsurancePolicyRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)
    stmt = select(PropertyInsurancePolicyRecord).where(PropertyInsurancePolicyRecord.deal_room_id == deal_room_id)
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()

    if not record:
        calc = _calculate_indicative_premium(
            policy_type="comprehensive_package",
            coverage_amount_usd=500000.0,
            deductible_amount_usd=1500.0,
            title_defect=True,
            natural_hazard=True,
            landlord_liability=True,
        )
        record = PropertyInsurancePolicyRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            property_id=room.listing_id or "prop-unknown",
            policy_type="comprehensive_package",
            underwriter_name=calc["underwriter_name"],
            policy_number=f"POL-TEY-{deal_room_id[:6].upper()}-01",
            coverage_amount_usd=500000.0,
            deductible_amount_usd=1500.0,
            annual_premium_usd=calc["annual_premium_usd"],
            title_defect_indemnity_active=True,
            natural_hazard_coverage=True,
            landlord_liability_active=True,
            status="quote_requested",
            binder_document_url=f"/documents/binder-sample-{deal_room_id[:6]}.pdf",
            effective_date=None,
            expiry_date=None,
            notes="Indicative quote generated via cross-border underwriting desk.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="PROPERTY_INSURANCE_RECORD_CREATED",
            entity=f"deal_room:{deal_room_id}",
            metadata_info={"record_id": record.id, "annual_premium_usd": record.annual_premium_usd},
        )

    return record


async def calculate_insurance_premium(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: CalculateInsurancePremiumRequest,
) -> PropertyInsurancePolicyRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_insurance_policy(db, deal_room_id, user_id)

    calc = _calculate_indicative_premium(
        policy_type=payload.policy_type,
        coverage_amount_usd=payload.coverage_amount_usd,
        deductible_amount_usd=payload.deductible_amount_usd,
        title_defect=payload.title_defect_indemnity_active,
        natural_hazard=payload.natural_hazard_coverage,
        landlord_liability=payload.landlord_liability_active,
    )

    record.policy_type = payload.policy_type
    record.coverage_amount_usd = payload.coverage_amount_usd
    record.deductible_amount_usd = payload.deductible_amount_usd
    record.title_defect_indemnity_active = payload.title_defect_indemnity_active
    record.natural_hazard_coverage = payload.natural_hazard_coverage
    record.landlord_liability_active = payload.landlord_liability_active
    record.annual_premium_usd = calc["annual_premium_usd"]
    record.underwriter_name = calc["underwriter_name"]

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="PROPERTY_INSURANCE_PREMIUM_RECALCULATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={"record_id": record.id, "annual_premium_usd": record.annual_premium_usd},
    )

    return record


async def update_insurance_policy(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: UpdateInsurancePolicyRequest,
) -> PropertyInsurancePolicyRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_insurance_policy(db, deal_room_id, user_id)

    record.status = payload.status
    if payload.underwriter_name is not None:
        record.underwriter_name = payload.underwriter_name
    if payload.policy_number is not None:
        record.policy_number = payload.policy_number
    if payload.binder_document_url is not None:
        record.binder_document_url = payload.binder_document_url
    if payload.effective_date is not None:
        record.effective_date = payload.effective_date
    if payload.expiry_date is not None:
        record.expiry_date = payload.expiry_date
    if payload.notes is not None:
        record.notes = payload.notes

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="PROPERTY_INSURANCE_STATUS_UPDATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={"record_id": record.id, "status": record.status},
    )

    return record
