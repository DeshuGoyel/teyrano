import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.resale_noc import ResaleNocRecord
from app.models.deal import DealRoom
from app.schemas.resale_noc import ResaleNocCreate, ResaleNocUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_resale_noc_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> ResaleNocRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(ResaleNocRecord).where(ResaleNocRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = ResaleNocRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            seller_user_id=room.seller_id or user_id,
            developer_name="Emaar Properties PJSC",
            developer_project_name="Downtown Dubai Residences",
            title_deed_number="TD-DLD-2026-99014",
            noc_application_number="NOC-EMAAR-2026-4401",
            outstanding_service_charges_usd=0.0,
            service_charge_cleared=True,
            noc_fee_usd=1500.0,
            noc_issue_date="2026-11-20",
            noc_expiry_date="2026-12-05",
            transfer_trustee_office="Al Tabimi Real Estate Trustee",
            transfer_appointment_date="2026-11-28",
            status="noc_issued",
            notes="Developer resale NOC issued with zero outstanding service charges.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_RESALE_NOC_RECORD",
            entity=f"resale_noc:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "developer": record.developer_name},
        )

    return record


async def update_resale_noc_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: ResaleNocUpdate,
) -> ResaleNocRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(ResaleNocRecord).where(ResaleNocRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=404, detail="Resale NOC record not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(record, field, val)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_RESALE_NOC_STATUS",
        entity=f"resale_noc:{record.id}",
        metadata_info={"deal_room_id": deal_room_id, "status": record.status},
    )

    return record
