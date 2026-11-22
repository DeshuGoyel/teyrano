"""Service for Multi-Currency Escrow Milestone Split & Partner Disbursals (Slice S54).

Strict honesty doctrine: Teyrano NEVER touches or holds customer funds.
Escrow funds are held and disbursed solely by the licensed escrow partner.
"""
from datetime import datetime, timezone
import hashlib
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.models.deal import DealRoom, DealParticipant
from app.models.escrow_split import EscrowMilestoneSplitRecord, EscrowDisbursalItem
from app.models.models import User
from app.schemas.escrow_split import (
    EscrowMilestoneSplitResponse,
    EscrowDisbursalItemResponse,
    EscrowMilestoneUpdateRequest,
)
from app.core.rbac import log_audit_event


STANDARD_MILESTONES = [
    {
        "milestone_code": "DEPOSIT_10",
        "milestone_name": "Initial Earnest Money Deposit (10%)",
        "percentage": 10.0,
        "trigger_condition": "Offer agreement accepted by buyer and seller; escrow deposit verified.",
    },
    {
        "milestone_code": "TITLE_CLEARANCE_40",
        "milestone_name": "Title Verification & No-Encumbrance Clearance (40%)",
        "percentage": 40.0,
        "trigger_condition": "7-check sourced title search and encumbrance certificate verified clear.",
    },
    {
        "milestone_code": "E_STAMP_40",
        "milestone_name": "Statutory e-Stamp & Conveyance Deed Execution (40%)",
        "percentage": 40.0,
        "trigger_condition": "Government e-Stamp duty paid and mutual digital closing execution completed.",
    },
    {
        "milestone_code": "HANDOVER_10",
        "milestone_name": "Physical Key Handover & Utility Possession Release (10%)",
        "percentage": 10.0,
        "trigger_condition": "Post-closing handover inspection signed and physical/digital key handover confirmed.",
    },
]


async def _assert_deal_room_participant(
    db: AsyncSession, deal_room_id: str, user: User
) -> DealRoom:
    stmt = select(DealRoom).where(DealRoom.id == deal_room_id)
    res = await db.execute(stmt)
    room = res.scalar_one_or_none()
    if not room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Deal room {deal_room_id} not found",
        )

    if room.buyer_id == user.id or room.seller_id == user.id:
        return room

    p_stmt = select(DealParticipant).where(
        DealParticipant.deal_room_id == deal_room_id,
        DealParticipant.user_id == user.id,
    )
    p_res = await db.execute(p_stmt)
    if not p_res.scalars().first():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not an active participant in this deal room",
        )
    return room


async def get_or_create_escrow_split(
    db: AsyncSession, deal_room_id: str, current_user: User
) -> EscrowMilestoneSplitResponse:
    room = await _assert_deal_room_participant(db, deal_room_id, current_user)

    stmt = select(EscrowMilestoneSplitRecord).where(
        EscrowMilestoneSplitRecord.deal_room_id == deal_room_id
    )
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()

    if not record:
        agreed_price = float(room.agreed_price or 25000000.0)
        currency = room.currency or "INR"
        # Determine buyer vs seller currencies
        buyer_currency = "AED" if currency == "AED" else "USD" if currency == "USD" else "AED"
        seller_currency = "INR" if currency == "INR" else currency

        # FX reference rate (e.g. 1 AED = 22.5 INR or 1:1)
        fx_rate = 22.5 if buyer_currency == "AED" and seller_currency == "INR" else 1.0
        total_deposit_amount = round(agreed_price / fx_rate, 2)
        tds_withholding = round(agreed_price * 0.01, 2)
        total_seller_proceeds = round(agreed_price - tds_withholding, 2)

        record = EscrowMilestoneSplitRecord(
            deal_room_id=deal_room_id,
            property_id=room.listing_id or f"prop-{deal_room_id[:8]}",
            licensed_escrow_partner=room.escrow_partner or "Licensed Trustee Escrow Partner",
            escrow_account_reference=room.escrow_reference or f"ESC-TRUST-{deal_room_id[:8].upper()}",
            buyer_deposit_currency=buyer_currency,
            total_deposit_amount=total_deposit_amount,
            seller_proceeds_currency=seller_currency,
            total_seller_proceeds=total_seller_proceeds,
            tds_withholding_amount=tds_withholding,
            status="active",
            notes="Standard 4-tier milestone escrow schedule established under conveyancing terms.",
        )
        db.add(record)
        await db.flush()

        # Seed milestone items
        for m in STANDARD_MILESTONES:
            pct = m["percentage"]
            amount_local = round((agreed_price * pct) / 100.0, 2)
            amount_fc = round((total_deposit_amount * pct) / 100.0, 2)
            item = EscrowDisbursalItem(
                split_record_id=record.id,
                milestone_code=m["milestone_code"],
                milestone_name=m["milestone_name"],
                percentage=pct,
                amount_fc=amount_fc,
                amount_local=amount_local,
                trigger_condition=m["trigger_condition"],
                status="released" if m["milestone_code"] == "DEPOSIT_10" else "pending",
                partner_transaction_ref=f"SWIFT-REL-{deal_room_id[:6].upper()}-01" if m["milestone_code"] == "DEPOSIT_10" else None,
                released_at=datetime.now(timezone.utc) if m["milestone_code"] == "DEPOSIT_10" else None,
            )
            db.add(item)

        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=current_user.id,
            action="escrow_milestone_split_created",
            entity="deal_room",
            metadata_info={"deal_room_id": deal_room_id, "total_deposit": total_deposit_amount, "currency": buyer_currency},
        )

    # Fetch items
    i_stmt = (
        select(EscrowDisbursalItem)
        .where(EscrowDisbursalItem.split_record_id == record.id)
        .order_by(EscrowDisbursalItem.created_at)
    )
    i_res = await db.execute(i_stmt)
    items = i_res.scalars().all()

    return EscrowMilestoneSplitResponse(
        id=record.id,
        deal_room_id=record.deal_room_id,
        property_id=record.property_id,
        licensed_escrow_partner=record.licensed_escrow_partner,
        escrow_account_reference=record.escrow_account_reference,
        buyer_deposit_currency=record.buyer_deposit_currency,
        total_deposit_amount=record.total_deposit_amount,
        seller_proceeds_currency=record.seller_proceeds_currency,
        total_seller_proceeds=record.total_seller_proceeds,
        tds_withholding_amount=record.tds_withholding_amount,
        status=record.status,
        notes=record.notes,
        disbursal_items=[EscrowDisbursalItemResponse.model_validate(i) for i in items],
        created_at=record.created_at,
        updated_at=record.updated_at,
    )


async def update_escrow_milestone(
    db: AsyncSession,
    deal_room_id: str,
    milestone_id: str,
    payload: EscrowMilestoneUpdateRequest,
    current_user: User,
) -> EscrowMilestoneSplitResponse:
    await _assert_deal_room_participant(db, deal_room_id, current_user)

    stmt = select(EscrowDisbursalItem).where(EscrowDisbursalItem.id == milestone_id)
    res = await db.execute(stmt)
    item = res.scalar_one_or_none()
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Milestone {milestone_id} not found",
        )

    if payload.status:
        item.status = payload.status
        if payload.status == "released" and not item.released_at:
            item.released_at = datetime.now(timezone.utc)
            if not payload.partner_transaction_ref:
                item.partner_transaction_ref = f"PARTNER-TX-{hashlib.sha256(item.id.encode()).hexdigest()[:12].upper()}"

    if payload.partner_transaction_ref:
        item.partner_transaction_ref = payload.partner_transaction_ref

    await db.commit()

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="escrow_milestone_updated",
        entity="deal_room",
        metadata_info={"deal_room_id": deal_room_id, "milestone_id": milestone_id, "status": item.status},
    )

    return await get_or_create_escrow_split(db, deal_room_id, current_user)
