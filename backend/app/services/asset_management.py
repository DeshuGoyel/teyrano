import uuid
from datetime import datetime, timezone
from typing import Optional, Tuple
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.models.models import User
from app.models.deal import DealRoom, DealParticipant
from app.models.property import Listing
from app.models.asset_management import RentalAssetRecord
from app.schemas.asset_management import (
    RentalAssetUpdateRequest,
    RentalYieldComputeRequest,
    RentalYieldComputeResponse,
)
from app.core.rbac import log_audit_event


def _now() -> datetime:
    return datetime.now(timezone.utc)


def calculate_yields(
    annual_rent: float,
    acquisition_price: float,
    annual_hoa_maintenance: float = 0.0,
    annual_property_insurance: float = 0.0,
    property_management_fee: float = 0.0,
    withholding_tax_pct: float = 0.0,
) -> Tuple[float, float, float]:
    """Calculate gross yield, net yield, and net annual income."""
    if acquisition_price <= 0:
        return 0.0, 0.0, 0.0

    gross_yield = round((annual_rent / acquisition_price) * 100, 2)
    total_expenses = annual_hoa_maintenance + annual_property_insurance + property_management_fee
    withholding_tax = round(annual_rent * (withholding_tax_pct / 100), 2)
    net_income = round(annual_rent - total_expenses - withholding_tax, 2)
    net_yield = round((net_income / acquisition_price) * 100, 2)

    return gross_yield, net_yield, net_income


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


async def get_or_create_asset_record(
    deal_room_id: str,
    current_user: User,
    db: AsyncSession,
) -> RentalAssetRecord:
    deal_room, role = await verify_deal_room_party(deal_room_id, current_user, db)

    stmt = select(RentalAssetRecord).where(RentalAssetRecord.deal_room_id == deal_room_id)
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()

    if not record:
        owner_id = deal_room.buyer_id or current_user.id
        property_id = "prop-default"
        if deal_room.listing_id:
            listing_res = await db.execute(
                select(Listing.property_id).where(Listing.id == deal_room.listing_id)
            )
            found_prop = listing_res.scalar_one_or_none()
            if found_prop:
                property_id = found_prop

        record = RentalAssetRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            property_id=property_id,
            owner_id=owner_id,
            lease_status="vacant",
            annual_rent=0.0,
            currency=deal_room.currency or "AED",
            security_deposit_amount=0.0,
            security_deposit_status="held_in_escrow",
            annual_hoa_maintenance=0.0,
            annual_property_insurance=0.0,
            property_management_fee=0.0,
            withholding_tax_pct=0.0,
            gross_yield_pct=0.0,
            net_yield_pct=0.0,
            net_annual_income=0.0,
            created_at=_now(),
            updated_at=_now(),
        )
        db.add(record)
        await db.commit()

        await log_audit_event(
            db=db,
            user_id=current_user.id,
            action="initiate_rental_asset_record",
            entity="rental_asset_record",
            metadata_info={"deal_room_id": deal_room_id, "record_id": record.id},
        )

    return record


async def update_asset_record(
    deal_room_id: str,
    payload: RentalAssetUpdateRequest,
    current_user: User,
    db: AsyncSession,
) -> RentalAssetRecord:
    deal_room, role = await verify_deal_room_party(deal_room_id, current_user, db)
    record = await get_or_create_asset_record(deal_room_id, current_user, db)

    if payload.lease_status is not None:
        record.lease_status = payload.lease_status
    if payload.tenant_name is not None:
        record.tenant_name = payload.tenant_name.strip() or None
    if payload.tenant_email is not None:
        record.tenant_email = payload.tenant_email.strip() or None
    if payload.lease_start_date is not None:
        record.lease_start_date = payload.lease_start_date
    if payload.lease_end_date is not None:
        record.lease_end_date = payload.lease_end_date
    if payload.annual_rent is not None:
        record.annual_rent = payload.annual_rent
    if payload.currency is not None:
        record.currency = payload.currency
    if payload.security_deposit_amount is not None:
        record.security_deposit_amount = payload.security_deposit_amount
    if payload.security_deposit_status is not None:
        record.security_deposit_status = payload.security_deposit_status
    if payload.registration_authority_ref is not None:
        record.registration_authority_ref = payload.registration_authority_ref.strip() or None
    if payload.annual_hoa_maintenance is not None:
        record.annual_hoa_maintenance = payload.annual_hoa_maintenance
    if payload.annual_property_insurance is not None:
        record.annual_property_insurance = payload.annual_property_insurance
    if payload.property_management_fee is not None:
        record.property_management_fee = payload.property_management_fee
    if payload.withholding_tax_pct is not None:
        record.withholding_tax_pct = payload.withholding_tax_pct
    if payload.notes is not None:
        record.notes = payload.notes.strip() or None

    # Recalculate yields using deal room agreed price as acquisition cost
    acquisition_price = float(deal_room.agreed_price or 1.0)
    gross, net, net_inc = calculate_yields(
        annual_rent=record.annual_rent,
        acquisition_price=acquisition_price,
        annual_hoa_maintenance=record.annual_hoa_maintenance,
        annual_property_insurance=record.annual_property_insurance,
        property_management_fee=record.property_management_fee,
        withholding_tax_pct=record.withholding_tax_pct,
    )
    record.gross_yield_pct = gross
    record.net_yield_pct = net
    record.net_annual_income = net_inc
    record.updated_at = _now()

    await db.commit()

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="update_rental_asset_record",
        entity="rental_asset_record",
        metadata_info={
            "deal_room_id": deal_room_id,
            "annual_rent": record.annual_rent,
            "lease_status": record.lease_status,
            "gross_yield": record.gross_yield_pct,
            "net_yield": record.net_yield_pct,
        },
    )

    return record


def compute_yield_projection(payload: RentalYieldComputeRequest) -> RentalYieldComputeResponse:
    gross, net, net_inc = calculate_yields(
        annual_rent=payload.annual_rent,
        acquisition_price=payload.acquisition_price,
        annual_hoa_maintenance=payload.annual_hoa_maintenance,
        annual_property_insurance=payload.annual_property_insurance,
        property_management_fee=payload.property_management_fee,
        withholding_tax_pct=payload.withholding_tax_pct,
    )
    total_expenses = (
        payload.annual_hoa_maintenance
        + payload.annual_property_insurance
        + payload.property_management_fee
    )
    withholding_tax = round(payload.annual_rent * (payload.withholding_tax_pct / 100), 2)

    tax_rule_notice = (
        f"Statutory withholding rate applied: {payload.withholding_tax_pct}%. "
        "For Indian property rented by Non-Residents (NRIs), Section 195 TDS is 31.2% unless a Lower Deduction Certificate (Form 13) is furnished. "
        "Residential tenancy in the UAE is exempt from corporate tax and VAT."
    )

    return RentalYieldComputeResponse(
        annual_rent=payload.annual_rent,
        acquisition_price=payload.acquisition_price,
        total_operating_expenses=round(total_expenses, 2),
        withholding_tax_amount=withholding_tax,
        net_annual_income=net_inc,
        gross_yield_pct=gross,
        net_yield_pct=net,
        currency=payload.currency,
        tax_rule_notice=tax_rule_notice,
        disclaimer=(
            "Estimate — verify before tax filing. Teyrano is a technology platform and not a tax or legal advisor."
        ),
    )
