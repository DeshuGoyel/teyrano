"""Slice S51: Cross-Border Tax Treaty (DTAA) & Foreign Tax Credit (FTC) Optimizer Service"""
from datetime import datetime, timezone
from typing import Optional, List
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.dtaa import DTAAReliefRecord
from app.models.deal import DealRoom, DealParticipant
from app.models.property import Listing, Property
from app.models.models import User
from app.schemas.dtaa import (
    DTAAReliefResponse,
    DTAAReliefUpdateRequest,
    StatutoryChallanPackResponse,
    StatutoryChallanItem,
    STATUTORY_DTAA_DISCLAIMER,
)
from app.core.rbac import log_audit_event


def resolve_treaty_profile(buyer_country: str, property_country: str):
    """Deterministic statutory treaty matrix between corridor countries."""
    corridor = f"{buyer_country.upper()}_{property_country.upper()}"

    if corridor == "AE_IN":
        return {
            "treaty_name": "India-UAE Double Tax Avoidance Agreement (DTAA)",
            "applicable_article": "Article 13(1) Capital Gains & Article 25 Relief",
            "domestic_tax_rate_pct": 20.0,
            "treaty_tax_rate_pct": 10.0,
            "effective_withholding_rate_pct": 10.0,
            "foreign_tax_credit_eligible": True,
            "ftc_reporting_form": "Indian Form 67 & UAE Corporate/Personal Residency Filing",
            "tax_sparing_clause_active": True,
        }
    elif corridor == "US_IN":
        return {
            "treaty_name": "US-India Bilateral Tax Treaty (1990)",
            "applicable_article": "Article 6 Immovable Property & Article 25 Foreign Tax Credit",
            "domestic_tax_rate_pct": 20.0,
            "treaty_tax_rate_pct": 15.0,
            "effective_withholding_rate_pct": 15.0,
            "foreign_tax_credit_eligible": True,
            "ftc_reporting_form": "IRS Form 1116 (Foreign Tax Credit)",
            "tax_sparing_clause_active": False,
        }
    elif corridor == "GB_IN":
        return {
            "treaty_name": "UK-India Double Taxation Convention (1993)",
            "applicable_article": "Article 6 Income from Immovable Property & Article 24 Credit",
            "domestic_tax_rate_pct": 20.0,
            "treaty_tax_rate_pct": 15.0,
            "effective_withholding_rate_pct": 15.0,
            "foreign_tax_credit_eligible": True,
            "ftc_reporting_form": "HMRC Self Assessment SA106 Foreign Pages",
            "tax_sparing_clause_active": True,
        }
    elif corridor == "IN_AE":
        return {
            "treaty_name": "India-UAE Double Tax Avoidance Agreement (DTAA)",
            "applicable_article": "Article 6 & Article 13 Immovable Property (Dubai DLD Sovereign)",
            "domestic_tax_rate_pct": 0.0,
            "treaty_tax_rate_pct": 0.0,
            "effective_withholding_rate_pct": 0.0,
            "foreign_tax_credit_eligible": True,
            "ftc_reporting_form": "Indian Form 67 Foreign Income Schedule FSI",
            "tax_sparing_clause_active": True,
        }
    else:
        return {
            "treaty_name": f"{buyer_country.upper()}-{property_country.upper()} Bilateral Tax Convention",
            "applicable_article": "Article 6 (Immovable Property) & Article 23/24 (Methods for Elimination of Double Taxation)",
            "domestic_tax_rate_pct": 20.0,
            "treaty_tax_rate_pct": 15.0,
            "effective_withholding_rate_pct": 15.0,
            "foreign_tax_credit_eligible": True,
            "ftc_reporting_form": "Standard OECD Foreign Tax Credit Form",
            "tax_sparing_clause_active": False,
        }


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
            detail="You are not authorized to view or configure tax treaty relief for this deal room.",
        )
    return deal_room


async def get_or_create_dtaa_relief(
    db: AsyncSession,
    deal_room_id: str,
    current_user: User,
) -> DTAAReliefResponse:
    """Retrieve existing DTAA relief record or initialize deterministic treaty rules."""
    deal_room = await verify_deal_room_party(db, deal_room_id, current_user.id)

    res = await db.execute(
        select(DTAAReliefRecord).where(DTAAReliefRecord.deal_room_id == deal_room_id)
    )
    record = res.scalars().first()

    if not record:
        listing_res = await db.execute(select(Listing).where(Listing.id == deal_room.listing_id))
        listing = listing_res.scalars().first()
        property_id = listing.property_id if listing else deal_room.listing_id

        prop_res = await db.execute(select(Property).where(Property.id == property_id))
        prop = prop_res.scalars().first()
        prop_country = prop.country_code if prop and prop.country_code else "IN"

        buyer_country = "AE" if prop_country == "IN" else "US"
        profile = resolve_treaty_profile(buyer_country, prop_country)

        record = DTAAReliefRecord(
            deal_room_id=deal_room_id,
            property_id=property_id,
            buyer_country=buyer_country,
            property_country=prop_country,
            treaty_name=profile["treaty_name"],
            applicable_article=profile["applicable_article"],
            status="draft",
            domestic_tax_rate_pct=profile["domestic_tax_rate_pct"],
            treaty_tax_rate_pct=profile["treaty_tax_rate_pct"],
            effective_withholding_rate_pct=profile["effective_withholding_rate_pct"],
            foreign_tax_credit_eligible=profile["foreign_tax_credit_eligible"],
            ftc_reporting_form=profile["ftc_reporting_form"],
            tax_sparing_clause_active=profile["tax_sparing_clause_active"],
            trc_reference_no=None,
            trc_valid_until=None,
            form_10f_acknowledged=False,
            challan_reference_no="ITR-CHALLAN-280-TDS",
            challan_amount=deal_room.agreed_price * (profile["effective_withholding_rate_pct"] / 100.0) if deal_room.agreed_price else 0.0,
            challan_date="2026-11-20",
            statutory_notes="Treaty benefits mapped under Section 90 of Income Tax Act 1961. Requires TRC submission.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

    resp = DTAAReliefResponse.model_validate(record)
    resp.statutory_disclaimer = STATUTORY_DTAA_DISCLAIMER
    return resp


async def update_dtaa_relief(
    db: AsyncSession,
    deal_room_id: str,
    payload: DTAAReliefUpdateRequest,
    current_user: User,
) -> DTAAReliefResponse:
    """Updates tax treaty configuration, TRC verification, and challan references."""
    await verify_deal_room_party(db, deal_room_id, current_user.id)

    res = await db.execute(
        select(DTAAReliefRecord).where(DTAAReliefRecord.deal_room_id == deal_room_id)
    )
    record = res.scalars().first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="DTAA relief record not found.",
        )

    if payload.buyer_country or payload.property_country:
        b_country = payload.buyer_country or record.buyer_country
        p_country = payload.property_country or record.property_country
        profile = resolve_treaty_profile(b_country, p_country)
        record.buyer_country = b_country
        record.property_country = p_country
        record.treaty_name = profile["treaty_name"]
        record.applicable_article = profile["applicable_article"]
        record.domestic_tax_rate_pct = profile["domestic_tax_rate_pct"]
        record.treaty_tax_rate_pct = profile["treaty_tax_rate_pct"]
        record.effective_withholding_rate_pct = profile["effective_withholding_rate_pct"]
        record.foreign_tax_credit_eligible = profile["foreign_tax_credit_eligible"]
        record.ftc_reporting_form = profile["ftc_reporting_form"]
        record.tax_sparing_clause_active = profile["tax_sparing_clause_active"]

    if payload.status is not None:
        record.status = payload.status
    if payload.trc_reference_no is not None:
        record.trc_reference_no = payload.trc_reference_no
    if payload.trc_valid_until is not None:
        record.trc_valid_until = payload.trc_valid_until
    if payload.form_10f_acknowledged is not None:
        record.form_10f_acknowledged = payload.form_10f_acknowledged
    if payload.challan_reference_no is not None:
        record.challan_reference_no = payload.challan_reference_no
    if payload.challan_amount is not None:
        record.challan_amount = payload.challan_amount
    if payload.challan_date is not None:
        record.challan_date = payload.challan_date
    if payload.statutory_notes is not None:
        record.statutory_notes = payload.statutory_notes

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="dtaa_relief_updated",
        entity="dtaa_relief_record",
        metadata_info={
            "deal_room_id": deal_room_id,
            "status": record.status,
            "treaty_name": record.treaty_name,
            "effective_withholding_rate_pct": record.effective_withholding_rate_pct,
        },
    )

    resp = DTAAReliefResponse.model_validate(record)
    resp.statutory_disclaimer = STATUTORY_DTAA_DISCLAIMER
    return resp


async def generate_statutory_challan_pack(
    db: AsyncSession,
    deal_room_id: str,
    current_user: User,
) -> StatutoryChallanPackResponse:
    """Constructs statutory challan pack and Form 15CA/CB documentation schedules."""
    deal_room = await verify_deal_room_party(db, deal_room_id, current_user.id)
    dtaa_record = await get_or_create_dtaa_relief(db, deal_room_id, current_user)

    schedule_fields = [
        StatutoryChallanItem(
            field_code="15CA_PART_C_SEC195",
            field_name="Section of Income-tax Act under which remittance is covered",
            field_value="Section 195 / Section 90 (Double Tax Avoidance Agreement)",
            guidance_note="Governing section for payments to non-resident entities/individuals.",
        ),
        StatutoryChallanItem(
            field_code="15CB_CA_UDIN_REF",
            field_name="Chartered Accountant UDIN Certificate Status",
            field_value=dtaa_record.trc_reference_no or "PENDING-CA-UDIN-VERIFICATION",
            guidance_note="Unique Document Identification Number issued by ICAI.",
        ),
        StatutoryChallanItem(
            field_code="TREATY_RATE_APPLIED",
            field_name="Tax Withholding Rate Applied under DTAA",
            field_value=f"{dtaa_record.effective_withholding_rate_pct}% (Domestic benchmark: {dtaa_record.domestic_tax_rate_pct}%)",
            guidance_note="Lower withholding benefit claimed subject to verified TRC & Form 10F.",
        ),
        StatutoryChallanItem(
            field_code="CHALLAN_TDS_280",
            field_name="ITNS 280 / ITNS 281 TDS Challan Reference",
            field_value=dtaa_record.challan_reference_no or "CHALLAN-ITNS-280-TDS",
            guidance_note="Tax deduction deposit receipt required before outward remittance authorization.",
        ),
        StatutoryChallanItem(
            field_code="AD_BANK_CODE_A2",
            field_name="Authorized Dealer (AD) Bank Branch Code & Outward Purpose",
            field_value="S0014 - Repatriation of sale proceeds of immovable property held in India",
            guidance_note="RBI outward remittance purpose code under FEMA LRS / Non-Resident regulations.",
        ),
    ]

    udin_checklist = [
        "Verified Tax Residency Certificate (TRC) issued by competent foreign authority",
        "Form 10F online self-declaration verified on Indian e-filing tax portal",
        "Computation of capital gains / rental yield certified under Section 195",
        "Form 15CB signed by peer-reviewed Chartered Accountant with active ICAI membership",
        "NRO bank account statement evidencing source of property consideration funds",
    ]

    return StatutoryChallanPackResponse(
        deal_room_id=deal_room_id,
        property_id=dtaa_record.property_id,
        challan_type="Form 15CA Part C & Form 15CB UDIN Certification Pack",
        statutory_form_number="Form 15CA (Part C) & Form 15CB",
        applicable_section="Section 195 read with Section 90 (DTAA Relief)",
        remitter_jurisdiction=dtaa_record.property_country,
        beneficiary_jurisdiction=dtaa_record.buyer_country,
        schedule_fields=schedule_fields,
        ad_bank_remittance_mandate="NRO to NRE / Foreign Currency Outward Remittance Schedule A2",
        udin_validation_checklist=udin_checklist,
        generated_at=datetime.now(timezone.utc),
        statutory_disclaimer=STATUTORY_DTAA_DISCLAIMER,
    )
