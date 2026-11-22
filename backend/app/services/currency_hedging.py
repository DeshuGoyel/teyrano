"""Service for Cross-Border Currency Hedging & Forward Rate Lock Advisory Desk (Slice S58)."""
from datetime import datetime, timezone, timedelta
from uuid import uuid4
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.models.deal import DealRoom, DealParticipant
from app.models.models import User
from app.models.currency_hedging import CurrencyForwardRateLockRecord
from app.schemas.currency_hedging import (
    CurrencyForwardRateLockResponse,
    CreateForwardRateLockRequest,
    UpdateForwardRateLockRequest,
)
from app.core.rbac import log_audit_event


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


def _to_response(record: CurrencyForwardRateLockRecord) -> CurrencyForwardRateLockResponse:
    return CurrencyForwardRateLockResponse(
        id=record.id,
        deal_room_id=record.deal_room_id,
        property_id=record.property_id,
        user_id=record.user_id,
        ad_bank_partner=record.ad_bank_partner,
        base_currency=record.base_currency,
        target_currency=record.target_currency,
        spot_fx_rate=record.spot_fx_rate,
        forward_fx_rate=record.forward_fx_rate,
        hedged_amount_base=record.hedged_amount_base,
        target_payout_amount=record.target_payout_amount,
        tenor_days=record.tenor_days,
        margin_bps=record.margin_bps,
        expiry_date=record.expiry_date,
        lock_status=record.lock_status,
        mandate_ref=record.mandate_ref,
        notes=record.notes,
        locked_at=record.locked_at,
        created_at=record.created_at,
        updated_at=record.updated_at,
    )


async def get_or_create_forward_rate_lock(
    db: AsyncSession, deal_room_id: str, current_user: User
) -> CurrencyForwardRateLockResponse:
    room = await _assert_deal_room_participant(db, deal_room_id, current_user)

    stmt = select(CurrencyForwardRateLockRecord).where(
        CurrencyForwardRateLockRecord.deal_room_id == deal_room_id
    )
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()

    if not record:
        agreed_price = float(room.agreed_price or 25000000.0)
        spot_rate = 22.85
        forward_rate = 23.15
        hedged_base = round(agreed_price / spot_rate, 2)
        target_payout = round(hedged_base * forward_rate, 2)
        expiry = (datetime.now(timezone.utc) + timedelta(days=60)).strftime("%Y-%m-%d")

        record = CurrencyForwardRateLockRecord(
            id=str(uuid4()),
            deal_room_id=deal_room_id,
            property_id=room.listing_id or "prop-unknown",
            user_id=current_user.id,
            ad_bank_partner="Standard Chartered Bank / Emirates NBD AD-Cat-I",
            base_currency="AED",
            target_currency="INR",
            spot_fx_rate=spot_rate,
            forward_fx_rate=forward_rate,
            hedged_amount_base=hedged_base,
            target_payout_amount=target_payout,
            tenor_days=60,
            margin_bps=30.0,
            expiry_date=expiry,
            lock_status="indicative_quote",
            mandate_ref=f"FX-LOCK-{uuid4().hex[:8].upper()}",
            notes="Indicative 60-day forward lock quote calculated via AD-Cat-I partner curve.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=current_user.id,
            action="CURRENCY_HEDGING_RECORD_INITIALIZED",
            entity=f"deal_room:{deal_room_id}",
            metadata_info={"record_id": record.id, "forward_rate": record.forward_fx_rate},
        )

    return _to_response(record)


async def create_or_recalculate_quote(
    db: AsyncSession,
    deal_room_id: str,
    payload: CreateForwardRateLockRequest,
    current_user: User,
) -> CurrencyForwardRateLockResponse:
    room = await _assert_deal_room_participant(db, deal_room_id, current_user)

    stmt = select(CurrencyForwardRateLockRecord).where(
        CurrencyForwardRateLockRecord.deal_room_id == deal_room_id
    )
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()

    spot_rate = 22.85
    tenor = payload.tenor_days or 60
    bps = 30.0 + (tenor / 30.0) * 5.0
    forward_rate = round(spot_rate + (bps / 10000.0) * spot_rate, 4)
    target_payout = round(payload.hedged_amount_base * forward_rate, 2)
    expiry = (datetime.now(timezone.utc) + timedelta(days=tenor)).strftime("%Y-%m-%d")

    if not record:
        record = CurrencyForwardRateLockRecord(
            id=str(uuid4()),
            deal_room_id=deal_room_id,
            property_id=room.listing_id or "prop-unknown",
            user_id=current_user.id,
            ad_bank_partner=payload.ad_bank_partner or "Standard Chartered / Emirates NBD AD-Cat-I",
            base_currency=payload.base_currency or "AED",
            target_currency=payload.target_currency or "INR",
            spot_fx_rate=spot_rate,
            forward_fx_rate=forward_rate,
            hedged_amount_base=payload.hedged_amount_base,
            target_payout_amount=target_payout,
            tenor_days=tenor,
            margin_bps=bps,
            expiry_date=expiry,
            lock_status="indicative_quote",
            mandate_ref=f"FX-LOCK-{uuid4().hex[:8].upper()}",
            notes=payload.notes or "Simulated forward quote with AD-Cat-I curve margins.",
        )
        db.add(record)
    else:
        record.base_currency = payload.base_currency or record.base_currency
        record.target_currency = payload.target_currency or record.target_currency
        record.hedged_amount_base = payload.hedged_amount_base
        record.tenor_days = tenor
        record.margin_bps = bps
        record.forward_fx_rate = forward_rate
        record.target_payout_amount = target_payout
        record.expiry_date = expiry
        record.lock_status = "indicative_quote"
        if payload.ad_bank_partner:
            record.ad_bank_partner = payload.ad_bank_partner
        if payload.notes:
            record.notes = payload.notes

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="CURRENCY_HEDGING_QUOTE_CALCULATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={"record_id": record.id, "forward_rate": record.forward_fx_rate, "tenor_days": record.tenor_days},
    )

    return _to_response(record)


async def update_forward_rate_lock_status(
    db: AsyncSession,
    deal_room_id: str,
    payload: UpdateForwardRateLockRequest,
    current_user: User,
) -> CurrencyForwardRateLockResponse:
    await _assert_deal_room_participant(db, deal_room_id, current_user)

    stmt = select(CurrencyForwardRateLockRecord).where(
        CurrencyForwardRateLockRecord.deal_room_id == deal_room_id
    )
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Currency hedging record not found for this deal room",
        )

    record.lock_status = payload.lock_status
    if payload.lock_status == "rate_locked":
        record.locked_at = datetime.now(timezone.utc)
    if payload.mandate_ref:
        record.mandate_ref = payload.mandate_ref
    if payload.notes:
        record.notes = payload.notes

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="CURRENCY_HEDGING_STATUS_UPDATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={"record_id": record.id, "status": record.lock_status, "mandate_ref": record.mandate_ref},
    )

    return _to_response(record)
