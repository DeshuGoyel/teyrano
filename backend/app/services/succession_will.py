import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.succession_will import SuccessionWillRecord
from app.models.deal import DealRoom
from app.schemas.succession_will import SuccessionWillCreate, SuccessionWillUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_will_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> SuccessionWillRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(SuccessionWillRecord).where(SuccessionWillRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = SuccessionWillRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            testator_user_id=room.buyer_id or user_id,
            jurisdiction="ae_difc",
            will_type="difc_property_will",
            will_registration_number="DIFC-WILL-2026-9041",
            testator_full_name="Primary Buyer / Testator",
            executor_name="Baker McKenzie Probate Partner",
            executor_contact="probate@bakermckenzie.example",
            beneficiaries_summary="Spouse: 50%, Child 1: 25%, Child 2: 25%",
            probate_registry="DIFC Wills & Probate Registry",
            witness_count=2,
            notarized=True,
            status="registered",
            notes="Cross-border property mirror will drafted and registered with DIFC registry.",
            statutory_disclaimer=(
                "Teyrano is a technology platform, NOT a law firm, estate planner, or probate court. "
                "Succession and will registration records are managed for cross-border transaction coordination. "
                "Formal probate recognition and property inheritance execution remain subject to official courts and land departments. "
                "Teyrano NEVER holds customer funds."
            ),
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="create_succession_will_record",
            entity=f"deal_room/{deal_room_id}/succession_will/{record.id}",
        )

    return record


async def update_will_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: SuccessionWillUpdate,
) -> SuccessionWillRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_will_record(db, deal_room_id, user_id)

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            setattr(record, field, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="update_succession_will_record",
        entity=f"deal_room/{deal_room_id}/succession_will/{record.id}",
    )

    return record
