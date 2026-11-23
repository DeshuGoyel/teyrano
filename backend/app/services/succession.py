"""Slice S49: Cross-Border Estate Succession & Will Registration Desk Service"""
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.succession import EstateSuccessionRecord
from app.models.deal import DealRoom, DealParticipant
from app.models.property import Listing
from app.models.models import User
from app.schemas.succession import (
    EstateSuccessionUpdateRequest,
    EstateSuccessionResponse,
    STATUTORY_ESTATE_DISCLAIMER,
)
from app.core.rbac import log_audit_event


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
        )
    )
    if not part_result.scalars().first():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view or edit estate succession details for this deal room.",
        )
    return deal_room


async def get_or_create_succession_record(
    db: AsyncSession,
    deal_room_id: str,
    current_user: User,
) -> EstateSuccessionResponse:
    """Gets or initializes the estate succession record for the deal room."""
    deal_room = await verify_deal_room_party(db, deal_room_id, current_user.id)

    res = await db.execute(
        select(EstateSuccessionRecord).where(EstateSuccessionRecord.deal_room_id == deal_room_id)
    )
    record = res.scalars().first()

    if not record:
        owner_id = deal_room.buyer_id or current_user.id
        listing_result = await db.execute(
            select(Listing.property_id).where(Listing.id == deal_room.listing_id)
        )
        property_id = listing_result.scalar_one_or_none() or deal_room.listing_id

        record = EstateSuccessionRecord(
            deal_room_id=deal_room_id,
            property_id=property_id,
            owner_id=owner_id,
            status="draft",
            jurisdiction="AE_DIFC",
            registry_authority="DIFC Wills Service Centre",
            primary_beneficiary_allocation_pct=100.0,
            contingent_beneficiary_allocation_pct=0.0,
            witness_count=0,
            is_notarized=False,
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

    resp = EstateSuccessionResponse.model_validate(record)
    resp.statutory_disclaimer = STATUTORY_ESTATE_DISCLAIMER
    return resp


async def update_succession_record(
    db: AsyncSession,
    deal_room_id: str,
    payload: EstateSuccessionUpdateRequest,
    current_user: User,
) -> EstateSuccessionResponse:
    """Updates will registration details, beneficiaries, and executor information."""
    await verify_deal_room_party(db, deal_room_id, current_user.id)

    res = await db.execute(
        select(EstateSuccessionRecord).where(EstateSuccessionRecord.deal_room_id == deal_room_id)
    )
    record = res.scalars().first()

    if not record:
        # initialize if not present
        await get_or_create_succession_record(db, deal_room_id, current_user)
        res = await db.execute(
            select(EstateSuccessionRecord).where(EstateSuccessionRecord.deal_room_id == deal_room_id)
        )
        record = res.scalars().first()

    update_data = payload.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(record, field, val)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="estate_succession_updated",
        entity="estate_succession_record",
        metadata_info={
            "deal_room_id": deal_room_id,
            "status": record.status,
            "jurisdiction": record.jurisdiction,
            "will_registration_ref": record.will_registration_ref,
        },
    )

    resp = EstateSuccessionResponse.model_validate(record)
    resp.statutory_disclaimer = STATUTORY_ESTATE_DISCLAIMER
    return resp
