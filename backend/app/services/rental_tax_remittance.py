import uuid
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.models.rental_tax_remittance import RentalTaxRemittanceRecord
from app.models.deal import DealRoom
from app.schemas.rental_tax_remittance import RentalTaxRemittanceCreate, RentalTaxRemittanceUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_rental_tax_remittance_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> RentalTaxRemittanceRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(RentalTaxRemittanceRecord).where(RentalTaxRemittanceRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        gross_rent = 36000.0
        tds_rate = 31.2
        tds_deducted = round(gross_rent * (tds_rate / 100.0), 2)
        net_rent = round(gross_rent - tds_deducted, 2)

        record = RentalTaxRemittanceRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            landlord_residency="non_resident_expat",
            tax_jurisdiction="in_incometax_sec195",
            gross_annual_rent_usd=gross_rent,
            withholding_tax_rate_pct=tds_rate,
            statutory_tds_deducted_usd=tds_deducted,
            net_remittable_rent_usd=net_rent,
            tan_deductor_number="DELT12345E",
            form_15cb_cert_number=None,
            form_15ca_ack_number=None,
            lower_deduction_cert_197=None,
            remittance_cleared=False,
            status="assessment_pending",
            notes=None,
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_RENTAL_TAX_REMITTANCE_RECORD",
            entity=f"rental_tax_remittance:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "gross_annual_rent_usd": record.gross_annual_rent_usd},
        )

    return record


async def update_rental_tax_remittance_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: RentalTaxRemittanceUpdate,
) -> RentalTaxRemittanceRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_rental_tax_remittance_record(db, deal_room_id, user_id)

    update_dict = payload.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(record, field, value)

    if "gross_annual_rent_usd" in update_dict or "withholding_tax_rate_pct" in update_dict:
        if "statutory_tds_deducted_usd" not in update_dict:
            record.statutory_tds_deducted_usd = round(
                record.gross_annual_rent_usd * (record.withholding_tax_rate_pct / 100.0), 2
            )
        if "net_remittable_rent_usd" not in update_dict:
            record.net_remittable_rent_usd = round(
                record.gross_annual_rent_usd - record.statutory_tds_deducted_usd, 2
            )

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_RENTAL_TAX_REMITTANCE_RECORD",
        entity=f"rental_tax_remittance:{record.id}",
        metadata_info={"updated_fields": list(update_dict.keys()), "status": record.status},
    )

    return record
