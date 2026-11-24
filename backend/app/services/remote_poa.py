import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.remote_poa import RemotePoARecord
from app.models.deal import DealRoom
from app.schemas.remote_poa import RemotePoACreate, RemotePoAUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_remote_poa_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> RemotePoARecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(RemotePoARecord).where(RemotePoARecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = RemotePoARecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            principal_name="Rahul Verma",
            attorney_name="Al Mansoori Legal Consultancy LLC",
            poa_scope="specific_purchase",
            notarization_jurisdiction="uae_digital_notary",
            notary_public_reference="DXB-NOTARY-VID-2026-902",
            apostille_sticker_number="MEA-APOSTILLE-DEL-2026-771",
            mofa_digital_stamp_id="MOFAIC-EATTEST-2026-443",
            video_session_scheduled=True,
            notarization_completed=True,
            status="mofa_attested",
            notes="Remote Power of Attorney executed via video notary session, apostilled under Hague convention and attested by UAE MoFAIC.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_REMOTE_POA_RECORD",
            entity=f"remote_poa:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "poa_scope": record.poa_scope},
        )

    return record


async def update_remote_poa_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    update_data: RemotePoAUpdate,
) -> RemotePoARecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)

    record = await get_or_create_remote_poa_record(db, deal_room_id, user_id)

    data = update_data.model_dump(exclude_unset=True)
    for field, value in data.items():
        if value is not None:
            setattr(record, field, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_REMOTE_POA_RECORD",
        entity=f"remote_poa:{record.id}",
        metadata_info={"updated_fields": list(data.keys()), "status": record.status},
    )

    return record
