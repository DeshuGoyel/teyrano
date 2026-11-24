import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.commercial_vat import CommercialVatRecord
from app.models.deal import DealRoom
from app.schemas.commercial_vat import CommercialVatCreate, CommercialVatUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_commercial_vat_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> CommercialVatRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(CommercialVatRecord).where(CommercialVatRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        taxable_price = float(room.agreed_price or 500000.0)
        vat_rate = 5.0
        statutory_vat = taxable_price * (vat_rate / 100.0)

        record = CommercialVatRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            property_classification="commercial_office",
            seller_fta_trn="100456789012345",
            buyer_fta_trn="100987654321098",
            taxable_consideration_usd=taxable_price,
            vat_rate_pct=vat_rate,
            statutory_vat_amount_usd=statutory_vat,
            input_tax_recoverable=True,
            reverse_charge_applicable=False,
            fta_tax_invoice_number="FTA-INV-2026-88901",
            status="tax_invoice_issued",
            notes="Commercial property VAT tax invoice issued in compliance with UAE VAT Decree Law No. 8 of 2017.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_COMMERCIAL_VAT_RECORD",
            entity=f"commercial_vat:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "statutory_vat_usd": record.statutory_vat_amount_usd},
        )

    return record


async def update_commercial_vat_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    update_data: CommercialVatUpdate,
) -> CommercialVatRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_commercial_vat_record(db, deal_room_id, user_id)

    patch_dict = update_data.model_dump(exclude_unset=True)
    for key, value in patch_dict.items():
        if value is not None:
            setattr(record, key, value)

    # Recalculate VAT if taxable_consideration or vat_rate changes
    if "taxable_consideration_usd" in patch_dict or "vat_rate_pct" in patch_dict:
        record.statutory_vat_amount_usd = record.taxable_consideration_usd * (record.vat_rate_pct / 100.0)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_COMMERCIAL_VAT_RECORD",
        entity=f"commercial_vat:{record.id}",
        metadata_info={"deal_room_id": deal_room_id, "updated_fields": list(patch_dict.keys())},
    )

    return record
