import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.ownership_partition import OwnershipPartitionRecord
from app.models.deal import DealRoom
from app.schemas.ownership_partition import OwnershipPartitionCreate, OwnershipPartitionUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_partition_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> OwnershipPartitionRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(OwnershipPartitionRecord).where(OwnershipPartitionRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = OwnershipPartitionRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            initiator_user_id=room.buyer_id or user_id,
            property_title_ref="TITLE-DXB-2026-7788",
            ownership_structure="tenancy_in_common",
            co_owners_count=2,
            share_distribution_json='{"primary_owner_pct": 50, "exiting_partner_pct": 50}',
            partition_type="partner_buyout",
            agreed_buyout_valuation_usd=450000.0,
            buyout_escrow_deposit_usd=45000.0,
            exit_party_name="Sanjay Verma",
            settlement_agreement_ref="SETTLE-DXB-2026-904",
            status="buyout_funded",
            notes="Tenancy-in-common 50/50 partition resolved via partner buyout settlement.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_OWNERSHIP_PARTITION_RECORD",
            entity=f"ownership_partition:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "partition_type": record.partition_type},
        )

    return record


async def update_partition_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: OwnershipPartitionUpdate,
) -> OwnershipPartitionRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(OwnershipPartitionRecord).where(OwnershipPartitionRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=404, detail="Ownership partition record not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(record, field, val)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_OWNERSHIP_PARTITION_STATUS",
        entity=f"ownership_partition:{record.id}",
        metadata_info={"deal_room_id": deal_room_id, "status": record.status},
    )

    return record
