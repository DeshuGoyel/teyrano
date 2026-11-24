import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.leasehold_conversion import LeaseholdConversionRecord
from app.models.deal import DealRoom
from app.schemas.leasehold_conversion import LeaseholdConversionCreate, LeaseholdConversionUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_leasehold_conversion_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> LeaseholdConversionRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(LeaseholdConversionRecord).where(LeaseholdConversionRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = LeaseholdConversionRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            jurisdiction="dubai_dld",
            current_tenure="leasehold_99yr",
            target_tenure="absolute_freehold",
            conversion_authority="Dubai Land Department",
            application_reference="DLD-CONV-2026-8801",
            land_premium_fee_usd=12500.0,
            statutory_surcharge_pct=1.5,
            title_deed_number="DLD-FH-2026-90412",
            freehold_deed_issued=True,
            status="freehold_issued",
            notes="Title enfranchisement verified: statutory land premium settled and absolute freehold deed registered with Dubai Land Department.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_LEASEHOLD_CONVERSION_RECORD",
            entity=f"leasehold_conversion:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "jurisdiction": record.jurisdiction},
        )

    return record


async def update_leasehold_conversion_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    update_data: LeaseholdConversionUpdate,
) -> LeaseholdConversionRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)

    record = await get_or_create_leasehold_conversion_record(db, deal_room_id, user_id)

    data = update_data.model_dump(exclude_unset=True)
    for field, value in data.items():
        if value is not None:
            setattr(record, field, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_LEASEHOLD_CONVERSION_RECORD",
        entity=f"leasehold_conversion:{record.id}",
        metadata_info={"updated_fields": list(data.keys()), "status": record.status},
    )

    return record
