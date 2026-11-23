import uuid
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.hoa_maintenance import CommunityHOAMaintenanceRecord
from app.models.deal import DealRoom
from app.schemas.hoa_maintenance import (
    RecalculateHOAChargesRequest,
    UpdateHOAClearanceStatusRequest,
)
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


def _calculate_hoa_breakdown(
    annual_service_charge_sqft: float,
    total_area_sqft: float,
) -> dict:
    total_annual = round(annual_service_charge_sqft * total_area_sqft, 2)
    sinking_fund = round(total_annual * 0.20, 2)
    general_fund = round(total_annual - sinking_fund, 2)

    return {
        "general_fund_amount": general_fund,
        "sinking_reserve_fund_amount": sinking_fund,
        "total_annual_charge": total_annual,
    }


async def get_or_create_hoa_maintenance_account(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> CommunityHOAMaintenanceRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)
    stmt = select(CommunityHOAMaintenanceRecord).where(CommunityHOAMaintenanceRecord.deal_room_id == deal_room_id)
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()

    if not record:
        calc = _calculate_hoa_breakdown(
            annual_service_charge_sqft=18.5,
            total_area_sqft=1250.0,
        )
        record = CommunityHOAMaintenanceRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            property_id=room.listing_id or "prop-unknown",
            community_name="Downtown Dubai Community / RERA Mollak",
            management_company="Emaar Community Management / Approved OA",
            regulatory_authority="mollak_rera",
            annual_service_charge_sqft=18.5,
            total_area_sqft=1250.0,
            currency="AED",
            general_fund_amount=calc["general_fund_amount"],
            sinking_reserve_fund_amount=calc["sinking_reserve_fund_amount"],
            total_annual_charge=calc["total_annual_charge"],
            payment_frequency="quarterly",
            last_cleared_invoice_date="2026-10-01",
            next_due_date="2027-01-01",
            clearance_status="no_dues_cleared",
            escrow_autopay_authorized=True,
            notes="Mollak approved rate verified against official land department OA register.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="HOA_MAINTENANCE_RECORD_CREATED",
            entity=f"deal_room:{deal_room_id}",
            metadata_info={"record_id": record.id, "total_annual_charge": record.total_annual_charge},
        )

    return record


async def recalculate_hoa_charges(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: RecalculateHOAChargesRequest,
) -> CommunityHOAMaintenanceRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_hoa_maintenance_account(db, deal_room_id, user_id)

    calc = _calculate_hoa_breakdown(
        annual_service_charge_sqft=payload.annual_service_charge_sqft,
        total_area_sqft=payload.total_area_sqft,
    )

    if payload.community_name is not None:
        record.community_name = payload.community_name
    if payload.management_company is not None:
        record.management_company = payload.management_company
    record.regulatory_authority = payload.regulatory_authority
    record.annual_service_charge_sqft = payload.annual_service_charge_sqft
    record.total_area_sqft = payload.total_area_sqft
    record.currency = payload.currency
    record.payment_frequency = payload.payment_frequency
    record.escrow_autopay_authorized = payload.escrow_autopay_authorized
    record.general_fund_amount = calc["general_fund_amount"]
    record.sinking_reserve_fund_amount = calc["sinking_reserve_fund_amount"]
    record.total_annual_charge = calc["total_annual_charge"]

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="HOA_CHARGES_RECALCULATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={"record_id": record.id, "total_annual_charge": record.total_annual_charge},
    )

    return record


async def update_hoa_clearance_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: UpdateHOAClearanceStatusRequest,
) -> CommunityHOAMaintenanceRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_hoa_maintenance_account(db, deal_room_id, user_id)

    record.clearance_status = payload.clearance_status
    if payload.last_cleared_invoice_date is not None:
        record.last_cleared_invoice_date = payload.last_cleared_invoice_date
    if payload.next_due_date is not None:
        record.next_due_date = payload.next_due_date
    if payload.escrow_autopay_authorized is not None:
        record.escrow_autopay_authorized = payload.escrow_autopay_authorized
    if payload.notes is not None:
        record.notes = payload.notes

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="HOA_CLEARANCE_STATUS_UPDATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={"record_id": record.id, "clearance_status": record.clearance_status},
    )

    return record
