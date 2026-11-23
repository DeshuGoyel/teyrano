"""
Slice S48: Capital Gains Tax (CGT) & Repatriation (Form 15CA/CB) Desk Service
"""
from datetime import date
from typing import Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.repatriation import RepatriationDeskRecord
from app.models.deal import DealRoom, DealParticipant
from app.models.property import Listing
from app.schemas.repatriation import (
    RepatriationDeskUpdateRequest,
    CapitalGainsComputeRequest,
    CapitalGainsComputeResponse,
    STATUTORY_HONESTY_DISCLAIMER,
)
from app.core.rbac import log_audit_event


def calculate_cgt_math(
    acquisition_date: Optional[date],
    sale_date: Optional[date],
    acquisition_cost: float,
    projected_sale_price: float,
    applicable_tax_rate_pct: Optional[float] = None,
    improvement_costs: float = 0.0,
    transfer_expenses: float = 0.0,
) -> Tuple[int, bool, float, float, float]:
    """
    Computes holding period, long-term asset status, capital gains, applicable tax rate, and estimated CGT.
    Returns: (holding_period_months, is_long_term, estimated_capital_gain, tax_rate_pct, estimated_cgt)
    """
    if acquisition_date and sale_date and sale_date >= acquisition_date:
        days = (sale_date - acquisition_date).days
        months = max(0, days // 30)
    else:
        months = 0

    # Immovable property holding period threshold in India is 24 months
    is_long_term = months >= 24

    net_sale_consideration = max(0.0, projected_sale_price - transfer_expenses)
    total_cost = acquisition_cost + improvement_costs
    estimated_capital_gain = max(0.0, net_sale_consideration - total_cost)

    if applicable_tax_rate_pct is not None and applicable_tax_rate_pct >= 0:
        tax_rate_pct = applicable_tax_rate_pct
    else:
        # Section 112 revised LTCG is 12.5% post-Budget 2024; STCG is 30% slab rate
        tax_rate_pct = 12.5 if is_long_term else 30.0

    estimated_cgt = (estimated_capital_gain * tax_rate_pct) / 100.0

    return (
        months,
        is_long_term,
        round(estimated_capital_gain, 2),
        round(tax_rate_pct, 2),
        round(estimated_cgt, 2),
    )


async def verify_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    """Verifies that the user is a valid participant or direct buyer/seller in the deal room."""
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    deal_room = result.scalars().first()
    if not deal_room:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Deal room not found",
        )

    if deal_room.buyer_id == user_id or deal_room.seller_id == user_id:
        return deal_room

    part_result = await db.execute(
        select(DealParticipant).where(
            DealParticipant.deal_room_id == deal_room_id,
            DealParticipant.user_id == user_id,
            DealParticipant.is_active.is_(True),
        )
    )
    if not part_result.scalars().first():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view or manage repatriation records for this deal room",
        )

    return deal_room


async def get_or_create_repatriation_record(
    db: AsyncSession,
    deal_room_id: str,
    current_user,
) -> RepatriationDeskRecord:
    deal_room = await verify_deal_room_party(db, deal_room_id, current_user.id)

    result = await db.execute(
        select(RepatriationDeskRecord).where(RepatriationDeskRecord.deal_room_id == deal_room_id)
    )
    record = result.scalars().first()

    if not record:
        listing_result = await db.execute(
            select(Listing.property_id).where(Listing.id == deal_room.listing_id)
        )
        property_id = listing_result.scalar_one_or_none() or deal_room.listing_id

        acq_cost = float(deal_room.agreed_price) if deal_room.agreed_price else 0.0

        record = RepatriationDeskRecord(
            deal_room_id=deal_room.id,
            property_id=property_id,
            owner_id=current_user.id,
            status="draft",
            currency=deal_room.currency or "INR",
            acquisition_cost=acq_cost,
            projected_sale_price=acq_cost,
            applicable_tax_rate_pct=12.5,
            section_195_tds_pct=20.0,
            remittance_currency="USD",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=current_user.id,
            action="repatriation_desk_initialized",
            entity="repatriation_record",
            metadata_info={"deal_room_id": deal_room.id, "initial_status": record.status},
        )

    return record


async def update_repatriation_record(
    db: AsyncSession,
    deal_room_id: str,
    payload: RepatriationDeskUpdateRequest,
    current_user,
) -> RepatriationDeskRecord:
    record = await get_or_create_repatriation_record(db, deal_room_id, current_user)

    update_data = payload.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(record, field, value)

    # Recalculate CGT and holding period
    months, is_long_term, est_gain, tax_rate, est_cgt = calculate_cgt_math(
        acquisition_date=record.acquisition_date,
        sale_date=record.sale_date,
        acquisition_cost=record.acquisition_cost,
        projected_sale_price=record.projected_sale_price,
        applicable_tax_rate_pct=record.applicable_tax_rate_pct,
    )
    record.holding_period_months = months
    record.is_long_term = is_long_term
    record.estimated_capital_gain = est_gain
    record.applicable_tax_rate_pct = tax_rate
    record.estimated_cgt_amount = est_cgt

    if payload.remittance_amount_fc is not None and payload.remittance_amount_fc > 0:
        record.remittance_amount_fc = payload.remittance_amount_fc
    elif record.remittance_fx_rate > 0 and record.projected_sale_price > 0:
        net_proceeds = max(0.0, record.projected_sale_price - record.estimated_cgt_amount)
        record.remittance_amount_fc = round(net_proceeds / record.remittance_fx_rate, 2)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="repatriation_desk_updated",
        entity="repatriation_record",
        metadata_info={
            "deal_room_id": deal_room_id,
            "status": record.status,
            "is_long_term": record.is_long_term,
            "estimated_capital_gain": record.estimated_capital_gain,
            "estimated_cgt_amount": record.estimated_cgt_amount,
        },
    )

    return record


def compute_cgt_projection(request: CapitalGainsComputeRequest) -> CapitalGainsComputeResponse:
    if request.sale_date < request.acquisition_date:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Sale date cannot be earlier than acquisition date",
        )

    months, is_long_term, est_gain, tax_rate, est_cgt = calculate_cgt_math(
        acquisition_date=request.acquisition_date,
        sale_date=request.sale_date,
        acquisition_cost=request.acquisition_cost,
        projected_sale_price=request.projected_sale_price,
        applicable_tax_rate_pct=request.applicable_tax_rate_pct,
        improvement_costs=request.improvement_costs or 0.0,
        transfer_expenses=request.transfer_expenses or 0.0,
    )

    sec195_pct = 20.0 if is_long_term else 30.0
    sec195_amount = (request.projected_sale_price * sec195_pct) / 100.0

    net_sale = max(0.0, request.projected_sale_price - (request.transfer_expenses or 0.0))
    total_cost = request.acquisition_cost + (request.improvement_costs or 0.0)

    tax_rule_notice = (
        f"Holding period: {months} months ({'Long-Term Capital Asset' if is_long_term else 'Short-Term Capital Asset'}). "
        f"Under Indian Section 112, LTCG on immovable property is taxed at 12.5% without indexation. "
        f"Section 195 withholding TDS of {sec195_pct}% applies to gross sale value unless a Section 197 Lower Deduction Certificate is obtained."
    )

    return CapitalGainsComputeResponse(
        holding_period_months=months,
        is_long_term=is_long_term,
        net_sale_consideration=round(net_sale, 2),
        total_cost_of_acquisition=round(total_cost, 2),
        estimated_capital_gain=est_gain,
        applicable_tax_rate_pct=tax_rate,
        estimated_cgt_amount=est_cgt,
        section_195_tds_pct=sec195_pct,
        estimated_section_195_tds_amount=round(sec195_amount, 2),
        currency=request.currency,
        fema_repatriation_eligible=True,
        tax_rule_notice=tax_rule_notice,
        disclaimer=STATUTORY_HONESTY_DISCLAIMER,
    )
