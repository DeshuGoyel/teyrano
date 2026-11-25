import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.models.distressed_liquidation_auction import DistressedLiquidationAuctionRecord
from app.models.deal import DealRoom
from app.schemas.distressed_liquidation_auction import DistressedLiquidationAuctionUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_distressed_liquidation_auction_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> DistressedLiquidationAuctionRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(DistressedLiquidationAuctionRecord).where(DistressedLiquidationAuctionRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = DistressedLiquidationAuctionRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            applicant_user_id=room.buyer_id or user_id,
            liquidation_reason="expat_repatriation_deadline",
            auction_platform_partner="Emirates Auction & DLD Liquidation Desk",
            market_valuation_usd=900000.0,
            distressed_reserve_price_usd=720000.0,
            auction_window_days=14,
            outstanding_mortgage_payoff_usd=320000.0,
            bank_liability_noc_reference=None,
            sub_registrar_expedite_slot=None,
            bank_debt_noc_cleared=False,
            auction_reserve_met=False,
            status="reserve_appraisal",
            notes=None,
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="CREATE_DISTRESSED_LIQUIDATION_AUCTION_RECORD",
            entity=f"distressed_liquidation_auction:{record.id}",
            metadata_info={"deal_room_id": deal_room_id, "liquidation_reason": record.liquidation_reason},
        )

    return record


async def update_distressed_liquidation_auction_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: DistressedLiquidationAuctionUpdate,
) -> DistressedLiquidationAuctionRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_distressed_liquidation_auction_record(db, deal_room_id, user_id)

    update_dict = payload.model_dump(exclude_unset=True)
    for field, value in update_dict.items():
        setattr(record, field, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="UPDATE_DISTRESSED_LIQUIDATION_AUCTION_RECORD",
        entity=f"distressed_liquidation_auction:{record.id}",
        metadata_info={"updated_fields": list(update_dict.keys()), "status": record.status},
    )

    return record
