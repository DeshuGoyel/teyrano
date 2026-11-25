import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.models.escrow_fx_spot_fixing import EscrowFxSpotFixingRecord
from app.models.deal import DealRoom
from app.schemas.escrow_fx_spot_fixing import EscrowFxSpotFixingUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_escrow_fx_spot_fixing_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> EscrowFxSpotFixingRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(EscrowFxSpotFixingRecord).where(EscrowFxSpotFixingRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = EscrowFxSpotFixingRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            source_currency="INR",
            settlement_currency="AED",
            fx_counterparty_bank="Standard Chartered Cross-Border FX Desk",
            escrow_notional_source_amount=75000000.0,
            spot_fixing_rate=22.95,
            locked_settlement_amount=3267973.86,
            variance_reserve_buffer_pct=1.5,
            fx_deal_ticket_reference=None,
            lrs_swift_mt103_ref=None,
            spot_rate_locked=False,
            swift_settlement_dispatched=False,
            status="quote_requested",
            notes=None,
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_ESCROW_FX_SPOT_FIXING_RECORD",
            entity=f"escrow_fx_spot_fixing:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "pair": f"{record.source_currency}/{record.settlement_currency}"},
        )

    return record


async def update_escrow_fx_spot_fixing_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: EscrowFxSpotFixingUpdate,
) -> EscrowFxSpotFixingRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_escrow_fx_spot_fixing_record(db, deal_room_id, user_id)

    update_dict = payload.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(record, field, value)

    if any(k in update_dict for k in ("escrow_notional_source_amount", "spot_fixing_rate")) and "locked_settlement_amount" not in update_dict:
        if record.spot_fixing_rate > 0:
            record.locked_settlement_amount = round(record.escrow_notional_source_amount / record.spot_fixing_rate, 2)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_ESCROW_FX_SPOT_FIXING_RECORD",
        entity=f"escrow_fx_spot_fixing:{record.id}",
        metadata_info={"updated_fields": list(update_dict.keys()), "status": record.status},
    )

    return record
