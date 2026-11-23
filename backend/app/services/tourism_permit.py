"""Holiday-home / short-term tourism permit desk service (S69)."""
from datetime import datetime
from typing import Tuple

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.core.rbac import log_audit_event
from app.models.deal import DealRoom
from app.models.models import User
from app.models.tourism_permit import TourismPermitRecord
from app.schemas.tourism_permit import UpdateTourismPermitRequest
from app.services.possession_handover import verify_deal_room_party

VALID_STATUSES = {"not_started", "applied", "active", "expired", "revoked"}


async def get_or_create_permit(
    deal_room_id: str, current_user: User, db: AsyncSession
) -> TourismPermitRecord:
    await verify_deal_room_party(deal_room_id, current_user, db)
    res = await db.execute(
        select(TourismPermitRecord).where(TourismPermitRecord.deal_room_id == deal_room_id)
    )
    record = res.scalar_one_or_none()
    if not record:
        record = TourismPermitRecord(deal_room_id=deal_room_id)
        db.add(record)
        await db.commit()
        await db.refresh(record)
        await log_audit_event(
            db=db,
            user_id=current_user.id,
            action="tourism_permit.initialized",
            entity="tourism_permit_record",
        )
    return record


async def update_permit(
    deal_room_id: str,
    payload: UpdateTourismPermitRequest,
    current_user: User,
    db: AsyncSession,
) -> Tuple[TourismPermitRecord, str]:
    deal_room, _role = await verify_deal_room_party(deal_room_id, current_user, db)
    res = await db.execute(
        select(TourismPermitRecord).where(TourismPermitRecord.deal_room_id == deal_room_id)
    )
    record = res.scalar_one_or_none()
    if not record:
        record = TourismPermitRecord(deal_room_id=deal_room_id)
        db.add(record)

    changes = payload.model_dump(exclude_unset=True, exclude_none=True)
    if "compliance_status" in changes and changes["compliance_status"] not in VALID_STATUSES:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid compliance_status.")

    for field, value in changes.items():
        setattr(record, field, value)
    record.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="tourism_permit.updated",
        entity="tourism_permit_record",
        metadata_info={"deal_room_id": deal_room.id, "fields": sorted(changes.keys())},
    )
    return record, _role
