import uuid
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.models.family_office_governance import FamilyOfficeGovernanceRecord
from app.models.deal import DealRoom
from app.schemas.family_office_governance import FamilyOfficeGovernanceCreate, FamilyOfficeGovernanceUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_family_office_governance_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> FamilyOfficeGovernanceRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(FamilyOfficeGovernanceRecord).where(FamilyOfficeGovernanceRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = FamilyOfficeGovernanceRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            family_office_name="Al Zahrani & Singhania Global Heritage SFO",
            holding_jurisdiction="difc_family_office",
            statutory_license_number="FO-REG-DIFC-2026-119",
            portfolio_properties_count=6,
            aggregate_holding_equity_usd=12500000.0,
            cross_border_beneficiaries_count=4,
            charter_document_ref=None,
            supervisory_council_chair="Karan Singhania",
            statutory_audit_firm="PricewaterhouseCoopers ME",
            governance_charter_ratified=False,
            kyc_fatca_crs_cleared=True,
            status="charter_drafting",
            notes=None,
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_FAMILY_OFFICE_GOVERNANCE_RECORD",
            entity=f"family_office_governance:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "family_office_name": record.family_office_name},
        )

    return record


async def update_family_office_governance_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: FamilyOfficeGovernanceUpdate,
) -> FamilyOfficeGovernanceRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_family_office_governance_record(db, deal_room_id, user_id)

    update_dict = payload.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(record, field, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_FAMILY_OFFICE_GOVERNANCE_RECORD",
        entity=f"family_office_governance:{record.id}",
        metadata_info={"updated_fields": list(update_dict.keys()), "status": record.status},
    )

    return record
