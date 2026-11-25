import uuid
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.models.delayed_handover_compensation import DelayedHandoverCompensationRecord
from app.models.deal import DealRoom
from app.schemas.delayed_handover_compensation import DelayedHandoverCompensationCreate, DelayedHandoverCompensationUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_delayed_handover_compensation_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> DelayedHandoverCompensationRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(DelayedHandoverCompensationRecord).where(DelayedHandoverCompensationRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = DelayedHandoverCompensationRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            contractual_completion_date="2025-12-31",
            projected_actual_handover_date="2026-11-24",
            delay_months=11,
            statutory_penal_rate_annual_pct=9.0,
            purchase_price_base_usd=500000.0,
            accumulated_compensation_usd=41250.0,
            rera_notice_reference="RERA-COMP-DXB-2026-881",
            escrow_retention_depository_bank="Mashreq Bank Escrow Div",
            developer_settlement_acknowledged=False,
            compensation_disbursed_to_buyer=False,
            status="claim_lodged",
            notes=None,
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_DELAYED_HANDOVER_COMPENSATION_RECORD",
            entity=f"delayed_handover_compensation:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "delay_months": record.delay_months},
        )

    return record


async def update_delayed_handover_compensation_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: DelayedHandoverCompensationUpdate,
) -> DelayedHandoverCompensationRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_delayed_handover_compensation_record(db, deal_room_id, user_id)

    update_dict = payload.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(record, field, value)

    # Recalculate compensation if financial parameters are modified
    if any(k in update_dict for k in ("purchase_price_base_usd", "statutory_penal_rate_annual_pct", "delay_months")) and "accumulated_compensation_usd" not in update_dict:
        rate = record.statutory_penal_rate_annual_pct / 100.0
        time_ratio = record.delay_months / 12.0
        record.accumulated_compensation_usd = round(record.purchase_price_base_usd * rate * time_ratio, 2)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_DELAYED_HANDOVER_COMPENSATION_RECORD",
        entity=f"delayed_handover_compensation:{record.id}",
        metadata_info={"updated_fields": list(update_dict.keys()), "status": record.status},
    )

    return record
