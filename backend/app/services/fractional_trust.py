import uuid
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.models.fractional_trust import FractionalTrustRecord
from app.models.deal import DealRoom
from app.schemas.fractional_trust import FractionalTrustCreate, FractionalTrustUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_fractional_trust_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> FractionalTrustRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(FractionalTrustRecord).where(FractionalTrustRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = FractionalTrustRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            spv_name="Teyrano DIFC SPV Ltd",
            jurisdiction="ae_difc",
            trustee_name="Apex Fund & Corporate Services Ltd",
            total_fractions=100,
            fraction_price_usd=6000.0,
            investor_fraction_count=15,
            investor_equity_share_pct=15.0,
            trust_deed_reference=None,
            spv_registration_number=None,
            trust_deed_sealed=False,
            status="structuring",
            notes=None,
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_FRACTIONAL_TRUST_RECORD",
            entity=f"fractional_trust:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "spv_name": record.spv_name},
        )

    return record


async def update_fractional_trust_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: FractionalTrustUpdate,
) -> FractionalTrustRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_fractional_trust_record(db, deal_room_id, user_id)

    update_dict = payload.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(record, field, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_FRACTIONAL_TRUST_RECORD",
        entity=f"fractional_trust:{record.id}",
        metadata_info={"updated_fields": list(update_dict.keys()), "status": record.status},
    )

    return record
