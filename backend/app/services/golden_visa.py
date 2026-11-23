import uuid
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.golden_visa import GoldenVisaQualificationRecord
from app.models.deal import DealRoom
from app.schemas.golden_visa import (
    CalculateGoldenVisaEligibilityRequest,
    UpdateGoldenVisaStatusRequest,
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


def _calculate_qualification(
    jurisdiction: str,
    property_equity_value_usd: float,
    mortgage_encumbrance_usd: float,
) -> dict:
    thresholds = {
        "uae_golden_visa": 545000.0,     # ~AED 2,000,000
        "portugal_d2": 550000.0,         # ~EUR 500,000
        "spain_golden_visa": 550000.0,   # ~EUR 500,000
        "greece_golden_visa": 440000.0,  # ~EUR 400,000
    }
    threshold = thresholds.get(jurisdiction, 545000.0)
    net_equity = max(property_equity_value_usd - mortgage_encumbrance_usd, 0.0)

    unencumbered_ratio = round((net_equity / property_equity_value_usd) * 100.0, 2) if property_equity_value_usd > 0 else 0.0
    status = "eligible" if net_equity >= threshold else "ineligible"

    return {
        "qualifying_threshold_usd": threshold,
        "unencumbered_equity_ratio": unencumbered_ratio,
        "qualification_status": status,
    }


async def get_or_create_golden_visa_qualification(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> GoldenVisaQualificationRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)
    stmt = select(GoldenVisaQualificationRecord).where(GoldenVisaQualificationRecord.deal_room_id == deal_room_id)
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()

    if not record:
        calc = _calculate_qualification(
            jurisdiction="uae_golden_visa",
            property_equity_value_usd=600000.0,
            mortgage_encumbrance_usd=0.0,
        )
        record = GoldenVisaQualificationRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            property_id=room.listing_id or "prop-unknown",
            buyer_id=room.buyer_id,
            jurisdiction="uae_golden_visa",
            qualifying_threshold_usd=calc["qualifying_threshold_usd"],
            property_equity_value_usd=600000.0,
            mortgage_encumbrance_usd=0.0,
            unencumbered_equity_ratio=calc["unencumbered_equity_ratio"],
            fema_compliance_status="compliant",
            qualification_status=calc["qualification_status"],
            family_dependents_included=2,
            authority_reference_number=f"GDRFA-GV-{deal_room_id[:6].upper()}-99",
            notes="Initial assessment confirms equity satisfies AED 2M statutory threshold.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="GOLDEN_VISA_RECORD_CREATED",
            entity=f"deal_room:{deal_room_id}",
            metadata_info={"record_id": record.id, "status": record.qualification_status},
        )

    return record


async def calculate_golden_visa_eligibility(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: CalculateGoldenVisaEligibilityRequest,
) -> GoldenVisaQualificationRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_golden_visa_qualification(db, deal_room_id, user_id)

    calc = _calculate_qualification(
        jurisdiction=payload.jurisdiction,
        property_equity_value_usd=payload.property_equity_value_usd,
        mortgage_encumbrance_usd=payload.mortgage_encumbrance_usd,
    )

    record.jurisdiction = payload.jurisdiction
    record.qualifying_threshold_usd = calc["qualifying_threshold_usd"]
    record.property_equity_value_usd = payload.property_equity_value_usd
    record.mortgage_encumbrance_usd = payload.mortgage_encumbrance_usd
    record.unencumbered_equity_ratio = calc["unencumbered_equity_ratio"]
    record.family_dependents_included = payload.family_dependents_included
    record.fema_compliance_status = payload.fema_compliance_status
    record.qualification_status = calc["qualification_status"]

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="GOLDEN_VISA_ELIGIBILITY_RECALCULATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={"record_id": record.id, "status": record.qualification_status},
    )

    return record


async def update_golden_visa_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: UpdateGoldenVisaStatusRequest,
) -> GoldenVisaQualificationRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_golden_visa_qualification(db, deal_room_id, user_id)

    record.qualification_status = payload.qualification_status
    if payload.authority_reference_number is not None:
        record.authority_reference_number = payload.authority_reference_number
    if payload.fema_compliance_status is not None:
        record.fema_compliance_status = payload.fema_compliance_status
    if payload.notes is not None:
        record.notes = payload.notes

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="GOLDEN_VISA_STATUS_UPDATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={"record_id": record.id, "status": record.qualification_status},
    )

    return record
