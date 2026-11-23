"""Service for Post-Possession NRI Utility & Municipality Tax Auto-Debit Desk (Slice S56).

Strict honesty doctrine: Teyrano provides billing aggregation and schedule reminders;
payments are processed via licensed banking bill-pay / BBPS / direct debit mandates.
"""
from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.models.deal import DealRoom, DealParticipant
from app.models.utility_billing import (
    PropertyUtilityAccountRecord,
    UtilityBillItemRecord,
)
from app.models.models import User
from app.schemas.utility_billing import (
    PropertyUtilityDeskResponse,
    PropertyUtilityAccountResponse,
    UtilityBillItemResponse,
    CreateUtilityAccountRequest,
    RecordBillPaymentRequest,
)
from app.core.rbac import log_audit_event


DEFAULT_UTILITY_TEMPLATES = [
    {
        "utility_type": "electricity",
        "provider_name": "State Electricity Board / DEWA",
        "account_consumer_number": "CA-88219401",
        "billing_cycle": "monthly",
        "mandate_bank": "Emirates NBD / HDFC NRE Direct Debit",
        "sample_bill": {
            "bill_period": "Current Cycle",
            "amount_local": 4850.0,
            "currency_local": "INR",
            "amount_converted": 215.55,
            "currency_converted": "AED",
            "due_date": "2026-12-15",
            "status": "unpaid",
        },
    },
    {
        "utility_type": "municipality_tax",
        "provider_name": "City Municipal Corporation / Housing Fee",
        "account_consumer_number": "TAX-PROP-2026-90",
        "billing_cycle": "quarterly",
        "mandate_bank": "Authorized Dealer Bank Mandate",
        "sample_bill": {
            "bill_period": "Q3 2026-27 Assessment",
            "amount_local": 12500.0,
            "currency_local": "INR",
            "amount_converted": 555.55,
            "currency_converted": "AED",
            "due_date": "2026-12-30",
            "status": "unpaid",
        },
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


async def get_or_create_utility_desk(
    db: AsyncSession, deal_room_id: str, current_user: User
) -> PropertyUtilityDeskResponse:
    room = await _assert_deal_room_participant(db, deal_room_id, current_user)

    stmt = select(PropertyUtilityAccountRecord).where(
        PropertyUtilityAccountRecord.deal_room_id == deal_room_id
    )
    res = await db.execute(stmt)
    accounts = res.scalars().all()

    currency_local = room.currency or "INR"
    currency_converted = "AED" if currency_local == "INR" else "USD"
    fx_rate = 22.5 if currency_local == "INR" and currency_converted == "AED" else 1.0

    if not accounts:
        # Seed standard utility and municipality tax accounts
        for tpl in DEFAULT_UTILITY_TEMPLATES:
            acc = PropertyUtilityAccountRecord(
                deal_room_id=deal_room_id,
                property_id=room.listing_id or f"prop-{deal_room_id[:8]}",
                owner_id=current_user.id,
                utility_type=tpl["utility_type"],
                provider_name=tpl["provider_name"],
                account_consumer_number=tpl["account_consumer_number"],
                billing_cycle=tpl["billing_cycle"],
                mandate_bank=tpl["mandate_bank"],
                mandate_status="active",
            )
            db.add(acc)
            await db.flush()

            sb = tpl["sample_bill"]
            bill = UtilityBillItemRecord(
                account_id=acc.id,
                bill_period=sb["bill_period"],
                amount_local=sb["amount_local"],
                currency_local=currency_local,
                amount_converted=round(sb["amount_local"] / fx_rate, 2),
                currency_converted=currency_converted,
                due_date=sb["due_date"],
                status=sb["status"],
            )
            db.add(bill)

        await db.commit()

        await log_audit_event(
            db=db,
            user_id=current_user.id,
            action="property_utility_desk_seeded",
            entity="deal_room",
            metadata_info={"deal_room_id": deal_room_id},
        )

        res = await db.execute(stmt)
        accounts = res.scalars().all()

    account_responses: List[PropertyUtilityAccountResponse] = []
    total_unpaid_local = 0.0
    total_unpaid_converted = 0.0

    for acc in accounts:
        b_stmt = (
            select(UtilityBillItemRecord)
            .where(UtilityBillItemRecord.account_id == acc.id)
            .order_by(UtilityBillItemRecord.due_date.desc())
        )
        b_res = await db.execute(b_stmt)
        bills = b_res.scalars().all()

        for b in bills:
            if b.status in ("unpaid", "scheduled", "overdue"):
                total_unpaid_local += b.amount_local
                total_unpaid_converted += b.amount_converted or 0.0

        account_responses.append(
            PropertyUtilityAccountResponse(
                id=acc.id,
                deal_room_id=acc.deal_room_id,
                property_id=acc.property_id,
                owner_id=acc.owner_id,
                utility_type=acc.utility_type,
                provider_name=acc.provider_name,
                account_consumer_number=acc.account_consumer_number,
                billing_cycle=acc.billing_cycle,
                mandate_bank=acc.mandate_bank,
                mandate_status=acc.mandate_status,
                bills=[UtilityBillItemResponse.model_validate(b) for b in bills],
                created_at=acc.created_at,
                updated_at=acc.updated_at,
            )
        )

    return PropertyUtilityDeskResponse(
        deal_room_id=deal_room_id,
        property_id=room.listing_id or f"prop-{deal_room_id[:8]}",
        accounts=account_responses,
        total_unpaid_local=round(total_unpaid_local, 2),
        total_unpaid_converted=round(total_unpaid_converted, 2),
        currency_local=currency_local,
        currency_converted=currency_converted,
    )


async def add_utility_account(
    db: AsyncSession,
    deal_room_id: str,
    payload: CreateUtilityAccountRequest,
    current_user: User,
) -> PropertyUtilityDeskResponse:
    room = await _assert_deal_room_participant(db, deal_room_id, current_user)

    acc = PropertyUtilityAccountRecord(
        deal_room_id=deal_room_id,
        property_id=room.listing_id or f"prop-{deal_room_id[:8]}",
        owner_id=current_user.id,
        utility_type=payload.utility_type,
        provider_name=payload.provider_name,
        account_consumer_number=payload.account_consumer_number,
        billing_cycle=payload.billing_cycle or "monthly",
        mandate_bank=payload.mandate_bank,
        mandate_status="active",
    )
    db.add(acc)
    await db.commit()

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="utility_account_added",
        entity="deal_room",
        metadata_info={"deal_room_id": deal_room_id, "provider": payload.provider_name},
    )

    return await get_or_create_utility_desk(db, deal_room_id, current_user)


async def record_bill_payment(
    db: AsyncSession,
    deal_room_id: str,
    bill_id: str,
    payload: RecordBillPaymentRequest,
    current_user: User,
) -> PropertyUtilityDeskResponse:
    await _assert_deal_room_participant(db, deal_room_id, current_user)

    stmt = select(UtilityBillItemRecord).where(UtilityBillItemRecord.id == bill_id)
    res = await db.execute(stmt)
    bill = res.scalar_one_or_none()
    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Bill item {bill_id} not found",
        )

    bill.status = "paid"
    bill.payment_clearance_ref = payload.payment_clearance_ref
    bill.paid_at = datetime.now(timezone.utc)
    await db.commit()

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="utility_bill_paid",
        entity="deal_room",
        metadata_info={"deal_room_id": deal_room_id, "bill_id": bill_id, "ref": payload.payment_clearance_ref},
    )

    return await get_or_create_utility_desk(db, deal_room_id, current_user)
