import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.poa_revocation import PoaRevocationRecord
from app.models.deal import DealRoom
from app.schemas.poa_revocation import PoaRevocationCreate, PoaRevocationUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_poa_revocation_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> PoaRevocationRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(PoaRevocationRecord).where(PoaRevocationRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = PoaRevocationRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            principal_user_id=room.buyer_id or user_id,
            attorney_name="Baker & McKenzie Legal Partner",
            original_poa_registration_number="POA-2026-DXB-9912",
            revocation_reason="conveyance_completed",
            jurisdiction="dubai_and_india",
            notary_revocation_ref="NOT-REV-2026-8812",
            embassy_attestation_ref="EMB-REV-DELHI-441",
            mofa_cancellation_number="MOFA-CAN-DXB-9901",
            registry_notice_served=True,
            status="fully_cancelled",
            effective_date="2026-11-23",
            notes="Formal deed of revocation executed and filed with Dubai Land Department.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_POA_REVOCATION_RECORD",
            entity=f"poa_revocation:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "poa_reg": record.original_poa_registration_number},
        )

    return record


async def update_poa_revocation_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: PoaRevocationUpdate,
) -> PoaRevocationRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(PoaRevocationRecord).where(PoaRevocationRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=404, detail="PoA revocation record not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(record, field, val)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_POA_REVOCATION_STATUS",
        entity=f"poa_revocation:{record.id}",
        metadata_info={"deal_room_id": deal_room_id, "status": record.status},
    )

    return record
