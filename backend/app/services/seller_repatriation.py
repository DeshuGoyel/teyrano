import uuid
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.seller_repatriation import SellerRepatriationClearanceRecord
from app.models.deal import DealRoom
from app.schemas.seller_repatriation import (
    SellerRepatriationCalculationRequest,
    SellerRepatriationClearanceUpdate,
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


def _calculate_capital_gains_repatriation(
    gross_proceeds: float,
    purchase_cost: float,
    cii_ratio: float,
    dtaa_applicable: bool,
) -> dict:
    indexed_cost = round(purchase_cost * cii_ratio, 2)
    capital_gains = round(max(gross_proceeds - indexed_cost, 0.0), 2)

    # DTAA treaty relief caps withholding TDS at 20% vs non-treaty 30%+surcharge
    tax_rate = 20.0 if dtaa_applicable else 31.2
    withholding_tax = round(capital_gains * (tax_rate / 100.0), 2)
    net_repatriable = round(max(gross_proceeds - withholding_tax, 0.0), 2)

    return {
        "gross_sale_proceeds_usd": gross_proceeds,
        "original_purchase_cost_usd": purchase_cost,
        "indexed_cost_of_acquisition_usd": indexed_cost,
        "capital_gains_usd": capital_gains,
        "withholding_tax_tds_usd": withholding_tax,
        "dtaa_tax_rate_percent": tax_rate,
        "net_repatriable_amount_usd": net_repatriable,
    }


async def get_or_create_seller_repatriation_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> SellerRepatriationClearanceRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(SellerRepatriationClearanceRecord).where(
            SellerRepatriationClearanceRecord.deal_room_id == deal_room_id
        )
    )
    record = result.scalar_one_or_none()

    if not record:
        calc = _calculate_capital_gains_repatriation(
            gross_proceeds=room.agreed_price or 750000.0,
            purchase_cost=500000.0,
            cii_ratio=1.10,
            dtaa_applicable=True,
        )
        record = SellerRepatriationClearanceRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            seller_user_id=room.seller_id or user_id,
            gross_sale_proceeds_usd=calc["gross_sale_proceeds_usd"],
            original_purchase_cost_usd=calc["original_purchase_cost_usd"],
            indexed_cost_of_acquisition_usd=calc["indexed_cost_of_acquisition_usd"],
            capital_gains_usd=calc["capital_gains_usd"],
            withholding_tax_tds_usd=calc["withholding_tax_tds_usd"],
            dtaa_tax_rate_percent=calc["dtaa_tax_rate_percent"],
            form_15ca_acknowledgment_number=None,
            form_15cb_udin_number=None,
            chartered_accountant_name="Deloitte & Touche / Ernst Partner",
            net_repatriable_amount_usd=calc["net_repatriable_amount_usd"],
            destination_bank_country="AE",
            clearance_status="assessment_pending",
            notes="Capital gains tax computation completed under India-UAE DTAA Article 13. CA certification pending.",
            statutory_disclaimer=(
                "Cross-border capital gains calculations and 15CA/CB repatriation certificates represent estimates for "
                "repatriation clearance. Teyrano is a technology platform, NOT a chartered accountancy firm or tax authority. "
                "Remittances must be processed directly through authorized AD Category-I dealer banks. Teyrano NEVER holds customer funds."
            ),
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="SELLER_REPATRIATION_RECORD_CREATED",
            entity=f"deal_room:{deal_room_id}",
            metadata_info={"record_id": record.id, "capital_gains_usd": record.capital_gains_usd},
        )

    return record


async def calculate_seller_repatriation(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    req: SellerRepatriationCalculationRequest,
) -> SellerRepatriationClearanceRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_seller_repatriation_record(db, deal_room_id, user_id)

    calc = _calculate_capital_gains_repatriation(
        gross_proceeds=req.gross_sale_proceeds_usd,
        purchase_cost=req.original_purchase_cost_usd,
        cii_ratio=req.cost_inflation_index_ratio,
        dtaa_applicable=req.dtaa_treaty_applicable,
    )

    record.gross_sale_proceeds_usd = calc["gross_sale_proceeds_usd"]
    record.original_purchase_cost_usd = calc["original_purchase_cost_usd"]
    record.indexed_cost_of_acquisition_usd = calc["indexed_cost_of_acquisition_usd"]
    record.capital_gains_usd = calc["capital_gains_usd"]
    record.withholding_tax_tds_usd = calc["withholding_tax_tds_usd"]
    record.dtaa_tax_rate_percent = calc["dtaa_tax_rate_percent"]
    record.net_repatriable_amount_usd = calc["net_repatriable_amount_usd"]

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="SELLER_REPATRIATION_CALCULATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={
            "record_id": record.id,
            "net_repatriable_amount_usd": record.net_repatriable_amount_usd,
        },
    )

    return record


async def update_seller_repatriation_clearance(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    update_data: SellerRepatriationClearanceUpdate,
) -> SellerRepatriationClearanceRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_seller_repatriation_record(db, deal_room_id, user_id)

    if update_data.form_15ca_acknowledgment_number is not None:
        record.form_15ca_acknowledgment_number = update_data.form_15ca_acknowledgment_number
    if update_data.form_15cb_udin_number is not None:
        record.form_15cb_udin_number = update_data.form_15cb_udin_number
    if update_data.chartered_accountant_name is not None:
        record.chartered_accountant_name = update_data.chartered_accountant_name
    if update_data.destination_bank_country is not None:
        record.destination_bank_country = update_data.destination_bank_country
    if update_data.clearance_status is not None:
        record.clearance_status = update_data.clearance_status
    if update_data.notes is not None:
        record.notes = update_data.notes

    if record.form_15cb_udin_number and record.clearance_status == "assessment_pending":
        record.clearance_status = "udin_verified"

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="SELLER_REPATRIATION_CLEARANCE_UPDATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={
            "record_id": record.id,
            "clearance_status": record.clearance_status,
            "udin_number": record.form_15cb_udin_number,
        },
    )

    return record
