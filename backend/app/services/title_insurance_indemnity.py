import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.models.title_insurance_indemnity import TitleInsuranceIndemnityRecord
from app.models.deal import DealRoom
from app.schemas.title_insurance_indemnity import TitleInsuranceIndemnityUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_title_insurance_indemnity_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> TitleInsuranceIndemnityRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(TitleInsuranceIndemnityRecord).where(TitleInsuranceIndemnityRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = TitleInsuranceIndemnityRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            underwriter_name="First American Title Insurance Co.",
            policy_jurisdiction="ae_difc_dld",
            insured_property_value_usd=850000.0,
            one_time_premium_usd=3400.0,
            survey_defect_rider_included=True,
            unknown_heir_claim_covered=True,
            policy_binder_reference=None,
            commitment_schedule_b_cleared=False,
            indemnity_policy_issued=False,
            status="underwriting_review",
            notes=None,
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_TITLE_INSURANCE_INDEMNITY_RECORD",
            entity=f"title_insurance_indemnity:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "underwriter_name": record.underwriter_name},
        )

    return record


async def update_title_insurance_indemnity_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: TitleInsuranceIndemnityUpdate,
) -> TitleInsuranceIndemnityRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_title_insurance_indemnity_record(db, deal_room_id, user_id)

    update_dict = payload.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(record, field, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_TITLE_INSURANCE_INDEMNITY_RECORD",
        entity=f"title_insurance_indemnity:{record.id}",
        metadata_info={"updated_fields": list(update_dict.keys()), "status": record.status},
    )

    return record
