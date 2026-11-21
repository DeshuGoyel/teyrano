import uuid
from datetime import datetime, timezone
from typing import Optional, Tuple
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status

from app.models.models import User
from app.models.deal import DealRoom, DealParticipant, DealStage
from app.models.possession_handover import PossessionHandover, PossessionSnagItem
from app.schemas.possession_handover import (
    CreateSnagItemRequest,
    UpdateSnagStatusRequest,
    RecordMeterReadingRequest,
    AcknowledgeKeyHandoverRequest,
)
from app.core.rbac import log_audit_event


def _now() -> datetime:
    return datetime.now(timezone.utc)


async def verify_deal_room_party(
    deal_room_id: str,
    current_user: User,
    db: AsyncSession,
) -> Tuple[DealRoom, str]:
    stmt = select(DealRoom).where(DealRoom.id == deal_room_id, DealRoom.is_active == True)
    res = await db.execute(stmt)
    deal_room = res.scalar_one_or_none()

    if not deal_room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deal room not found or inactive.",
        )

    role = None
    if getattr(current_user, "is_admin", False):
        role = "admin"
    elif current_user.id == deal_room.buyer_id:
        role = "buyer"
    elif current_user.id == deal_room.seller_id:
        role = "seller"
    else:
        part_stmt = select(DealParticipant).where(
            DealParticipant.deal_room_id == deal_room_id,
            DealParticipant.user_id == current_user.id,
            DealParticipant.is_active == True,
        )
        part_res = await db.execute(part_stmt)
        part = part_res.scalar_one_or_none()
        if part:
            role = part.role

    if not role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not an authorized party or participant of this deal room.",
        )

    return deal_room, role


async def get_or_create_handover(
    deal_room_id: str,
    current_user: User,
    db: AsyncSession,
) -> PossessionHandover:
    deal_room, role = await verify_deal_room_party(deal_room_id, current_user, db)

    stmt = (
        select(PossessionHandover)
        .where(PossessionHandover.deal_room_id == deal_room_id)
        .options(selectinload(PossessionHandover.snags))
    )
    res = await db.execute(stmt)
    handover = res.scalar_one_or_none()

    if not handover:
        handover = PossessionHandover(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            status="scheduled",
            possession_type="vacant_possession",
            utility_noc_status="pending",
            keys_released_by_seller=False,
            keys_acknowledged_by_buyer=False,
            snag_count=0,
            snags_resolved_count=0,
            handover_token=f"POSS-{uuid.uuid4().hex[:8].upper()}",
            created_at=_now(),
            updated_at=_now(),
        )
        handover.snags = []
        db.add(handover)
        await db.commit()

        await log_audit_event(
            db=db,
            user_id=current_user.id,
            action="initiate_possession_handover",
            entity="possession_handover",
            metadata_info={"deal_room_id": deal_room_id, "token": handover.handover_token},
        )

    return handover


async def add_snag_item(
    deal_room_id: str,
    payload: CreateSnagItemRequest,
    current_user: User,
    db: AsyncSession,
) -> PossessionHandover:
    handover = await get_or_create_handover(deal_room_id, current_user, db)

    snag = PossessionSnagItem(
        id=str(uuid.uuid4()),
        handover_id=handover.id,
        title=payload.title.strip(),
        area_name=payload.area_name.strip() if payload.area_name else "General",
        severity=payload.severity or "minor",
        status="open",
        photo_url=payload.photo_url.strip() if payload.photo_url else None,
        reported_by=current_user.id,
        created_at=_now(),
        updated_at=_now(),
    )
    handover.snags.append(snag)

    handover.snag_count = len(handover.snags)
    if handover.status == "scheduled":
        handover.status = "inspected"
    handover.updated_at = _now()

    await db.commit()

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="add_possession_snag",
        entity="possession_snag_item",
        metadata_info={"handover_id": handover.id, "title": snag.title, "area": snag.area_name},
    )

    return handover


async def update_snag_status(
    deal_room_id: str,
    snag_id: str,
    payload: UpdateSnagStatusRequest,
    current_user: User,
    db: AsyncSession,
) -> PossessionHandover:
    handover = await get_or_create_handover(deal_room_id, current_user, db)

    target_snag = next((s for s in handover.snags if s.id == snag_id), None)
    if not target_snag:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Snag item not found in this handover record.",
        )

    old_status = target_snag.status
    target_snag.status = payload.status
    if payload.resolution_note:
        target_snag.resolution_note = payload.resolution_note.strip()
    target_snag.updated_at = _now()

    resolved_count = sum(1 for s in handover.snags if s.status in ("rectified", "accepted_as_is"))
    handover.snags_resolved_count = resolved_count

    if len(handover.snags) > 0 and resolved_count == len(handover.snags):
        if handover.status == "inspected":
            handover.status = "snags_resolved"
    handover.updated_at = _now()

    await db.commit()

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="update_possession_snag_status",
        entity="possession_snag_item",
        metadata_info={"old_status": old_status, "new_status": target_snag.status},
    )

    return handover


async def record_meter_readings(
    deal_room_id: str,
    payload: RecordMeterReadingRequest,
    current_user: User,
    db: AsyncSession,
) -> PossessionHandover:
    handover = await get_or_create_handover(deal_room_id, current_user, db)

    if payload.electricity_meter_reading is not None:
        handover.electricity_meter_reading = payload.electricity_meter_reading.strip()
    if payload.water_meter_reading is not None:
        handover.water_meter_reading = payload.water_meter_reading.strip()
    if payload.gas_meter_reading is not None:
        handover.gas_meter_reading = payload.gas_meter_reading.strip()

    if payload.utility_noc_status is not None:
        handover.utility_noc_status = payload.utility_noc_status
        if payload.utility_noc_status == "cleared":
            handover.utility_cleared_at = _now()

    if payload.utility_noc_ref is not None:
        handover.utility_noc_ref = payload.utility_noc_ref.strip()

    handover.updated_at = _now()
    await db.commit()

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="record_utility_meter_readings",
        entity="possession_handover",
        metadata_info={
            "electricity": handover.electricity_meter_reading,
            "water": handover.water_meter_reading,
            "noc_status": handover.utility_noc_status,
        },
    )

    return handover


async def acknowledge_key_handover(
    deal_room_id: str,
    payload: AcknowledgeKeyHandoverRequest,
    current_user: User,
    db: AsyncSession,
) -> PossessionHandover:
    deal_room, role = await verify_deal_room_party(deal_room_id, current_user, db)
    handover = await get_or_create_handover(deal_room_id, current_user, db)

    now = _now()
    if payload.action == "seller_release":
        if role not in ("seller", "admin"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the seller (or authorized escrow trustee) can release physical keys.",
            )
        handover.keys_released_by_seller = True
        handover.keys_released_at = now
        if payload.handover_token:
            handover.handover_token = payload.handover_token.strip()

    elif payload.action == "buyer_acknowledge":
        if role not in ("buyer", "admin"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the buyer can formally acknowledge physical key receipt.",
            )
        handover.keys_acknowledged_by_buyer = True
        handover.keys_acknowledged_at = now

    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Action must be either 'seller_release' or 'buyer_acknowledge'.",
        )

    if payload.inspection_notes:
        handover.inspection_notes = payload.inspection_notes.strip()

    # If both parties have released and acknowledged keys, conclude handover
    if handover.keys_released_by_seller and handover.keys_acknowledged_by_buyer:
        handover.status = "completed"
        deal_room.current_stage = DealStage.POSSESSION
        deal_room.updated_at = now

    handover.updated_at = now
    await db.commit()

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action=f"key_handover_{payload.action}",
        entity="possession_handover",
        metadata_info={
            "action": payload.action,
            "released": handover.keys_released_by_seller,
            "acknowledged": handover.keys_acknowledged_by_buyer,
            "status": handover.status,
        },
    )

    return handover
