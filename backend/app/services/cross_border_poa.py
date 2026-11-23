import uuid
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.cross_border_poa import CrossBorderPoARecord
from app.models.deal import DealRoom
from app.schemas.cross_border_poa import CrossBorderPoACreate, CrossBorderPoAUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_poa_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> CrossBorderPoARecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(CrossBorderPoARecord).where(CrossBorderPoARecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = CrossBorderPoARecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            principal_user_id=room.buyer_id or user_id,
            attorney_name="Baker & McKenzie / Al Tamimi Legal Partner",
            attorney_id_ref="BAR-UAE-2026-8812",
            poa_scope="property_purchase",
            origin_country="IN",
            target_jurisdiction="dubai_dld",
            draft_document_url="/documents/poa-bilingual-draft-sample.pdf",
            notary_status="pending",
            apostille_ref=None,
            mofa_attestation_status="pending",
            mofa_attestation_number=None,
            consular_stamp_verified=False,
            status="drafting",
            expiry_date="2027-11-23",
            notes="Cross-border bilingual Power of Attorney drafted for overseas conveyance.",
            statutory_disclaimer=(
                "Teyrano is a technology platform, NOT a legal notary, law firm, or embassy consular service. "
                "Power of Attorney validity requires independent notarization, Apostille / MOFA attestation, "
                "and formal acceptance by the jurisdictional land registry. Teyrano NEVER holds customer funds."
            ),
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="POA_RECORD_CREATED",
            entity=f"deal_room:{deal_room_id}",
            metadata_info={"record_id": record.id, "poa_scope": record.poa_scope},
        )

    return record


async def update_poa_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    update_data: CrossBorderPoAUpdate,
) -> CrossBorderPoARecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_poa_record(db, deal_room_id, user_id)

    if update_data.attorney_name is not None:
        record.attorney_name = update_data.attorney_name
    if update_data.attorney_id_ref is not None:
        record.attorney_id_ref = update_data.attorney_id_ref
    if update_data.poa_scope is not None:
        record.poa_scope = update_data.poa_scope
    if update_data.draft_document_url is not None:
        record.draft_document_url = update_data.draft_document_url
    if update_data.notary_status is not None:
        record.notary_status = update_data.notary_status
    if update_data.apostille_ref is not None:
        record.apostille_ref = update_data.apostille_ref
    if update_data.mofa_attestation_status is not None:
        record.mofa_attestation_status = update_data.mofa_attestation_status
    if update_data.mofa_attestation_number is not None:
        record.mofa_attestation_number = update_data.mofa_attestation_number
    if update_data.consular_stamp_verified is not None:
        record.consular_stamp_verified = update_data.consular_stamp_verified
    if update_data.status is not None:
        record.status = update_data.status
    if update_data.expiry_date is not None:
        record.expiry_date = update_data.expiry_date
    if update_data.notes is not None:
        record.notes = update_data.notes

    # Auto-upgrade status if notarized and mofa attested
    if record.notary_status == "notarized" and record.mofa_attestation_status in ("attested", "waived_apostille"):
        record.status = "fully_attested"

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="POA_RECORD_UPDATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={
            "record_id": record.id,
            "status": record.status,
            "notary_status": record.notary_status,
            "mofa_attestation_status": record.mofa_attestation_status,
        },
    )

    return record
