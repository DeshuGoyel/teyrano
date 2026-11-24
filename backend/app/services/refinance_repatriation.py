import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.refinance_repatriation import RefinanceRepatriationRecord
from app.models.deal import DealRoom
from app.schemas.refinance_repatriation import RefinanceRepatriationCreate, RefinanceRepatriationUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_refinance_repatriation_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> RefinanceRepatriationRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(RefinanceRepatriationRecord).where(RefinanceRepatriationRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = RefinanceRepatriationRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            remittance_type="outward_repatriation",
            source_country="AE",
            destination_country="IN",
            repatriation_amount_usd=float(room.agreed_price or 250000.0),
            authorized_dealer_bank="Emirates NBD AD Category 1",
            rbi_lrs_clearance_ref="RBI-LRS-2026-DXB-0081",
            fema_15cb_cert_number="FEMA-15CB-MUM-2026-4410",
            central_bank_approval_number="CBUAE-OUT-2026-9901",
            tax_withholding_usd=0.0,
            funds_credited=True,
            status="central_bank_cleared",
            notes="Cross-border capital repatriation cleared under RBI LRS and UAE Central Bank outward remittance protocol.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_REFINANCE_REPATRIATION_RECORD",
            entity=f"refinance_repatriation:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "amount_usd": record.repatriation_amount_usd},
        )

    return record


async def update_refinance_repatriation_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    update_data: RefinanceRepatriationUpdate,
) -> RefinanceRepatriationRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_refinance_repatriation_record(db, deal_room_id, user_id)

    patch_dict = update_data.model_dump(exclude_unset=True)
    for key, value in patch_dict.items():
        if value is not None:
            setattr(record, key, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_REFINANCE_REPATRIATION_RECORD",
        entity=f"refinance_repatriation:{record.id}",
        metadata_info={"deal_room_id": deal_room_id, "updated_fields": list(patch_dict.keys())},
    )

    return record
