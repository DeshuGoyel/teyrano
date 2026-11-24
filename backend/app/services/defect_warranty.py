import uuid
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.models.defect_warranty import DefectWarrantyRecord
from app.models.deal import DealRoom
from app.schemas.defect_warranty import DefectWarrantyCreate, DefectWarrantyUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_defect_warranty_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> DefectWarrantyRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(DefectWarrantyRecord).where(DefectWarrantyRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = DefectWarrantyRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            contractor_name="Arabtec Construction LLC",
            decennial_liability_years=10,
            statutory_regime="uae_civil_code_art880",
            retention_escrow_amount_usd=30000.0,
            retention_pct=5.0,
            defects_liability_end_date="2027-11-24",
            snagging_audit_cleared=False,
            retention_released=False,
            warranty_certificate_number=None,
            escrow_retention_release_ref=None,
            status="active_liability",
            notes=None,
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_DEFECT_WARRANTY_RECORD",
            entity=f"defect_warranty:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "contractor_name": record.contractor_name},
        )

    return record


async def update_defect_warranty_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: DefectWarrantyUpdate,
) -> DefectWarrantyRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_defect_warranty_record(db, deal_room_id, user_id)

    update_dict = payload.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(record, field, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_DEFECT_WARRANTY_RECORD",
        entity=f"defect_warranty:{record.id}",
        metadata_info={"updated_fields": list(update_dict.keys()), "status": record.status},
    )

    return record
