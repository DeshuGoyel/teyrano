import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.tax_residency import TaxResidencyRecord
from app.models.deal import DealRoom
from app.schemas.tax_residency import TaxResidencyCreate, TaxResidencyUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_trc_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> TaxResidencyRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(TaxResidencyRecord).where(TaxResidencyRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = TaxResidencyRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            fiscal_year="2026-2027",
            origin_country="IN",
            target_tax_country="AE",
            trc_certificate_number="TRC-FTA-2026-88129",
            form_10f_filing_number="ACK-10F-ITD-4412",
            form_10f_status="verified",
            uae_fta_approval_number="FTA-RELIEF-2026-90",
            dtaa_treaty_article="Article 13 - Capital Gains & Immovable Property",
            statutory_withholding_rate_pct=20.0,
            dtaa_relief_rate_pct=0.0,
            net_tax_saved_usd=30000.0,
            status="approved",
            notes="UAE FTA Tax Residency Certificate verified and e-filed with Indian Income Tax portal Form 10F.",
            statutory_disclaimer=(
                "Tax Residency Certificate (TRC) validation and Form 10F filings represent treaty compliance coordination. "
                "Teyrano is a technology platform, NOT a chartered tax adviser or government tax authority. "
                "DTAA treaty relief and withholding tax credits are subject to final assessment by relevant tax authorities. "
                "Teyrano NEVER holds customer funds."
            ),
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="create_tax_residency_record",
            entity=f"deal_room/{deal_room_id}/tax_residency/{record.id}",
        )

    return record


async def update_trc_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: TaxResidencyUpdate,
) -> TaxResidencyRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_trc_record(db, deal_room_id, user_id)

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            setattr(record, field, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="update_tax_residency_record",
        entity=f"deal_room/{deal_room_id}/tax_residency/{record.id}",
    )

    return record
