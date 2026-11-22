import uuid
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.municipal_tax import MunicipalTaxFilingRecord
from app.models.deal import DealRoom
from app.schemas.municipal_tax import (
    CreateOrUpdateMunicipalTaxRequest,
    UpdateMunicipalTaxStatusRequest,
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


async def get_or_create_municipal_tax(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> MunicipalTaxFilingRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    stmt = select(MunicipalTaxFilingRecord).where(MunicipalTaxFilingRecord.deal_room_id == deal_room_id)
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()

    if not record:
        record = MunicipalTaxFilingRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            property_id=room.listing_id or "prop-unknown",
            tax_authority="bbmp_property_tax",
            assessment_year="2026-2027",
            annual_tax_due=450.0,
            currency="USD",
            challan_reference_no=f"CHALLAN-{deal_room_id[:6].upper()}-2026",
            payment_status="assessed",
            ca_form_15cb_required=True,
            ca_form_15cb_status="documents_uploaded",
            ca_membership_no="ICAI-294810",
            dossier_url=f"https://vault.teyrano.internal/dossiers/tax-{deal_room_id[:8]}.pdf",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="MUNICIPAL_TAX_RECORD_CREATED",
            entity=f"deal_room:{deal_room_id}",
            metadata_info={"record_id": record.id, "tax_authority": record.tax_authority, "annual_due": record.annual_tax_due},
        )

    return record


async def create_or_update_municipal_tax(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: CreateOrUpdateMunicipalTaxRequest,
) -> MunicipalTaxFilingRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_municipal_tax(db, deal_room_id, user_id)

    record.tax_authority = payload.tax_authority
    record.assessment_year = payload.assessment_year
    record.annual_tax_due = payload.annual_tax_due
    record.currency = payload.currency
    record.ca_form_15cb_required = payload.ca_form_15cb_required
    if payload.challan_reference_no:
        record.challan_reference_no = payload.challan_reference_no

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="MUNICIPAL_TAX_ASSESSMENT_UPDATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={
            "record_id": record.id,
            "tax_authority": record.tax_authority,
            "assessment_year": record.assessment_year,
            "annual_due": record.annual_tax_due,
        },
    )

    return record


async def update_municipal_tax_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: UpdateMunicipalTaxStatusRequest,
) -> MunicipalTaxFilingRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_municipal_tax(db, deal_room_id, user_id)

    if payload.payment_status:
        record.payment_status = payload.payment_status
    if payload.challan_reference_no:
        record.challan_reference_no = payload.challan_reference_no
    if payload.ca_form_15cb_status:
        record.ca_form_15cb_status = payload.ca_form_15cb_status
    if payload.ca_membership_no:
        record.ca_membership_no = payload.ca_membership_no
    if payload.dossier_url:
        record.dossier_url = payload.dossier_url

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="MUNICIPAL_TAX_STATUS_UPDATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={
            "record_id": record.id,
            "payment_status": record.payment_status,
            "ca_status": record.ca_form_15cb_status,
        },
    )

    return record
