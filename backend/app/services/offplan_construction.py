import uuid
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.offplan_construction import OffPlanConstructionMilestoneRecord
from app.models.deal import DealRoom
from app.schemas.offplan_construction import OffPlanConstructionMilestoneUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_offplan_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> OffPlanConstructionMilestoneRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(OffPlanConstructionMilestoneRecord).where(
            OffPlanConstructionMilestoneRecord.deal_room_id == deal_room_id
        )
    )
    record = result.scalar_one_or_none()

    if not record:
        record = OffPlanConstructionMilestoneRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            project_name="Burj Crown Residences",
            developer_name="Emaar Properties PJSC",
            rera_project_number="RERA-PRJ-2026-904",
            escrow_account_number="ESC-DLD-99210-441",
            escrow_bank_name="Emirates NBD Escrow Trust",
            oqood_registration_number="OQOOD-2026-DXB-771",
            construction_stage="superstructure_structure",
            completion_percentage=45.0,
            inspection_authority="rera_dld_audit",
            last_inspection_date="2026-11-15",
            developer_disbursement_authorized=False,
            disbursement_amount_usd=65000.0,
            liquidated_damages_risk_flag=False,
            status="on_schedule",
            notes="45% superstructure certified by RERA engineering audit. Milestone disbursement on hold pending buyer acknowledgment.",
            statutory_disclaimer=(
                "Construction progress and escrow disbursements reflect third-party engineering audits and statutory "
                "RERA/DLD escrow disclosures. Teyrano is a technology platform, NOT a project engineer or escrow holder. "
                "Funds are held exclusively in licensed project escrow accounts. Teyrano NEVER holds customer funds."
            ),
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="OFFPLAN_CONSTRUCTION_RECORD_CREATED",
            entity=f"deal_room:{deal_room_id}",
            metadata_info={"record_id": record.id, "project_name": record.project_name},
        )

    return record


async def update_offplan_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    update_data: OffPlanConstructionMilestoneUpdate,
) -> OffPlanConstructionMilestoneRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_offplan_record(db, deal_room_id, user_id)

    if update_data.construction_stage is not None:
        record.construction_stage = update_data.construction_stage
    if update_data.completion_percentage is not None:
        record.completion_percentage = update_data.completion_percentage
    if update_data.inspection_authority is not None:
        record.inspection_authority = update_data.inspection_authority
    if update_data.last_inspection_date is not None:
        record.last_inspection_date = update_data.last_inspection_date
    if update_data.developer_disbursement_authorized is not None:
        record.developer_disbursement_authorized = update_data.developer_disbursement_authorized
    if update_data.disbursement_amount_usd is not None:
        record.disbursement_amount_usd = update_data.disbursement_amount_usd
    if update_data.liquidated_damages_risk_flag is not None:
        record.liquidated_damages_risk_flag = update_data.liquidated_damages_risk_flag
    if update_data.status is not None:
        record.status = update_data.status
    if update_data.notes is not None:
        record.notes = update_data.notes

    # Automatic stage handling
    if record.developer_disbursement_authorized:
        record.status = "disbursement_approved"
    elif record.completion_percentage >= 100.0:
        record.status = "completed"

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="OFFPLAN_CONSTRUCTION_RECORD_UPDATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={
            "record_id": record.id,
            "completion_percentage": record.completion_percentage,
            "developer_disbursement_authorized": record.developer_disbursement_authorized,
            "status": record.status,
        },
    )

    return record
