import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.project_liquidation import ProjectLiquidationRecord
from app.models.deal import DealRoom
from app.schemas.project_liquidation import ProjectLiquidationCreate, ProjectLiquidationUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_project_liquidation_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> ProjectLiquidationRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(ProjectLiquidationRecord).where(ProjectLiquidationRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = ProjectLiquidationRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            investor_user_id=room.buyer_id or user_id,
            project_name="The Palm Crest Tower C",
            developer_name="Stallion Properties FZE",
            rera_project_number="RERA-PRJ-2022-8819",
            cancellation_order_ref="DLD-CAN-DECREE-2025-104",
            liquidation_committee="Dubai Special Judicial Committee for Cancelled Projects",
            court_appointed_liquidator="PwC Middle East Restructuring & Judicial Liquidation",
            total_invested_amount_usd=120000.0,
            approved_claim_amount_usd=108000.0,
            liquidation_dividend_pct=90.0,
            claim_registration_number="LIQ-CLAIM-DXB-2026-7788",
            payout_status="dividend_approved",
            notes="Claim approved by Special Judicial Committee; liquidation trust dividend scheduled for payout.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_PROJECT_LIQUIDATION_RECORD",
            entity=f"project_liquidation:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "approved_claim_usd": record.approved_claim_amount_usd},
        )

    return record


async def update_project_liquidation_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    update_data: ProjectLiquidationUpdate,
) -> ProjectLiquidationRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_project_liquidation_record(db, deal_room_id, user_id)

    patch_dict = update_data.model_dump(exclude_unset=True)
    for key, value in patch_dict.items():
        if value is not None:
            setattr(record, key, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_PROJECT_LIQUIDATION_RECORD",
        entity=f"project_liquidation:{record.id}",
        metadata_info={"deal_room_id": deal_room_id, "updated_fields": list(patch_dict.keys())},
    )

    return record
