import uuid
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.models.dual_citizen_probate import DualCitizenProbateRecord
from app.models.deal import DealRoom
from app.schemas.dual_citizen_probate import DualCitizenProbateCreate, DualCitizenProbateUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_dual_citizen_probate_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> DualCitizenProbateRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(DualCitizenProbateRecord).where(DualCitizenProbateRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = DualCitizenProbateRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            primary_citizenship="in_india",
            secondary_citizenship="ae_uae",
            probate_jurisdiction="difc_wills_court",
            estate_gross_value_usd=850000.0,
            estimated_stamp_duty_usd=17000.0,
            applicable_treaty="India-UAE Bilateral Investment Treaty & Judicial Enforcement Protocol",
            probate_grant_reference=None,
            testamentary_executor_name="Emirates Trustee & Fiduciary Corp",
            apostilled_death_cert_ref=None,
            letters_of_administration_issued=False,
            statutory_stamp_duty_cleared=False,
            status="dossier_compilation",
            notes=None,
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_DUAL_CITIZEN_PROBATE_RECORD",
            entity=f"dual_citizen_probate:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "primary_citizenship": record.primary_citizenship},
        )

    return record


async def update_dual_citizen_probate_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: DualCitizenProbateUpdate,
) -> DualCitizenProbateRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_dual_citizen_probate_record(db, deal_room_id, user_id)

    update_dict = payload.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(record, field, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_DUAL_CITIZEN_PROBATE_RECORD",
        entity=f"dual_citizen_probate:{record.id}",
        metadata_info={"updated_fields": list(update_dict.keys()), "status": record.status},
    )

    return record
