"""Service for Digital Tenant Onboarding & Municipal Tenancy Registration (Slice S59)."""
from datetime import datetime, timezone, timedelta
from uuid import uuid4
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.models.deal import DealRoom, DealParticipant
from app.models.models import User
from app.models.tenancy_registration import DigitalTenancyRegistrationRecord
from app.schemas.tenancy_registration import (
    DigitalTenancyResponse,
    CreateTenancyRegistrationRequest,
    UpdateTenancyStatusRequest,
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


def _to_response(record: DigitalTenancyRegistrationRecord) -> DigitalTenancyResponse:
    return DigitalTenancyResponse(
        id=record.id,
        deal_room_id=record.deal_room_id,
        property_id=record.property_id,
        landlord_user_id=record.landlord_user_id,
        tenant_name=record.tenant_name,
        tenant_national_id_or_passport=record.tenant_national_id_or_passport,
        tenant_email=record.tenant_email,
        tenant_phone=record.tenant_phone,
        lease_start_date=record.lease_start_date,
        lease_end_date=record.lease_end_date,
        annual_rent_amount=record.annual_rent_amount,
        security_deposit_amount=record.security_deposit_amount,
        currency=record.currency,
        ejari_or_municipal_system=record.ejari_or_municipal_system,
        municipal_contract_number=record.municipal_contract_number,
        registration_status=record.registration_status,
        deposit_custody_status=record.deposit_custody_status,
        certificate_ref=record.certificate_ref,
        notes=record.notes,
        registered_at=record.registered_at,
        created_at=record.created_at,
        updated_at=record.updated_at,
    )


async def get_or_create_tenancy_registration(
    db: AsyncSession, deal_room_id: str, current_user: User
) -> DigitalTenancyResponse:
    room = await _assert_deal_room_participant(db, deal_room_id, current_user)

    stmt = select(DigitalTenancyRegistrationRecord).where(
        DigitalTenancyRegistrationRecord.deal_room_id == deal_room_id
    )
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()

    if not record:
        now = datetime.now(timezone.utc)
        start_date = (now + timedelta(days=15)).strftime("%Y-%m-%d")
        end_date = (now + timedelta(days=380)).strftime("%Y-%m-%d")

        record = DigitalTenancyRegistrationRecord(
            id=str(uuid4()),
            deal_room_id=deal_room_id,
            property_id=room.listing_id or "prop-unknown",
            landlord_user_id=room.buyer_id or current_user.id,
            tenant_name="Dr. Sameer Al-Mansoor",
            tenant_national_id_or_passport="EID-784-1988-912048-1",
            tenant_email="sameer.almansoor@example.com",
            tenant_phone="+971-50-881-9921",
            lease_start_date=start_date,
            lease_end_date=end_date,
            annual_rent_amount=165000.0,
            security_deposit_amount=16500.0,
            currency="AED",
            ejari_or_municipal_system="DUBAI_REST_E_EJARI",
            municipal_contract_number=f"EJARI-{uuid4().hex[:8].upper()}",
            registration_status="signed_by_parties",
            deposit_custody_status="held_in_licensed_deposit_scheme",
            certificate_ref="EJARI-CERT-PENDING-SUBMISSION",
            notes="Digital standard unified tenancy contract mutually signed with negative sublease covenant.",
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=current_user.id,
            action="TENANCY_REGISTRATION_INITIALIZED",
            entity=f"deal_room:{deal_room_id}",
            metadata_info={"record_id": record.id, "tenant_name": record.tenant_name},
        )

    return _to_response(record)


async def create_or_update_tenancy(
    db: AsyncSession,
    deal_room_id: str,
    payload: CreateTenancyRegistrationRequest,
    current_user: User,
) -> DigitalTenancyResponse:
    room = await _assert_deal_room_participant(db, deal_room_id, current_user)

    stmt = select(DigitalTenancyRegistrationRecord).where(
        DigitalTenancyRegistrationRecord.deal_room_id == deal_room_id
    )
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()

    if not record:
        record = DigitalTenancyRegistrationRecord(
            id=str(uuid4()),
            deal_room_id=deal_room_id,
            property_id=room.listing_id or "prop-unknown",
            landlord_user_id=room.buyer_id or current_user.id,
            tenant_name=payload.tenant_name,
            tenant_national_id_or_passport=payload.tenant_national_id_or_passport,
            tenant_email=payload.tenant_email,
            tenant_phone=payload.tenant_phone,
            lease_start_date=payload.lease_start_date,
            lease_end_date=payload.lease_end_date,
            annual_rent_amount=payload.annual_rent_amount,
            security_deposit_amount=payload.security_deposit_amount,
            currency=payload.currency or "AED",
            ejari_or_municipal_system=payload.ejari_or_municipal_system or "DUBAI_REST_E_EJARI",
            municipal_contract_number=f"EJARI-{uuid4().hex[:8].upper()}",
            registration_status="signed_by_parties",
            deposit_custody_status="held_in_licensed_deposit_scheme",
            certificate_ref="EJARI-CERT-PENDING-SUBMISSION",
            notes=payload.notes,
        )
        db.add(record)
    else:
        record.tenant_name = payload.tenant_name
        record.tenant_national_id_or_passport = payload.tenant_national_id_or_passport
        record.tenant_email = payload.tenant_email
        record.tenant_phone = payload.tenant_phone
        record.lease_start_date = payload.lease_start_date
        record.lease_end_date = payload.lease_end_date
        record.annual_rent_amount = payload.annual_rent_amount
        record.security_deposit_amount = payload.security_deposit_amount
        if payload.currency:
            record.currency = payload.currency
        if payload.ejari_or_municipal_system:
            record.ejari_or_municipal_system = payload.ejari_or_municipal_system
        if payload.notes:
            record.notes = payload.notes

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="TENANCY_REGISTRATION_CREATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={"record_id": record.id, "tenant": record.tenant_name, "rent": record.annual_rent_amount},
    )

    return _to_response(record)


async def update_tenancy_status(
    db: AsyncSession,
    deal_room_id: str,
    payload: UpdateTenancyStatusRequest,
    current_user: User,
) -> DigitalTenancyResponse:
    await _assert_deal_room_participant(db, deal_room_id, current_user)

    stmt = select(DigitalTenancyRegistrationRecord).where(
        DigitalTenancyRegistrationRecord.deal_room_id == deal_room_id
    )
    res = await db.execute(stmt)
    record = res.scalar_one_or_none()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tenancy registration record not found for this deal room",
        )

    if payload.registration_status:
        record.registration_status = payload.registration_status
        if payload.registration_status in ("submitted_to_portal", "ejari_certificate_issued"):
            record.registered_at = datetime.now(timezone.utc)
            record.certificate_ref = f"EJARI-ATTESTED-{uuid4().hex[:8].upper()}"

    if payload.deposit_custody_status:
        record.deposit_custody_status = payload.deposit_custody_status
    if payload.municipal_contract_number:
        record.municipal_contract_number = payload.municipal_contract_number
    if payload.certificate_ref:
        record.certificate_ref = payload.certificate_ref
    if payload.notes:
        record.notes = payload.notes

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="TENANCY_STATUS_UPDATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={"record_id": record.id, "status": record.registration_status, "certificate_ref": record.certificate_ref},
    )

    return _to_response(record)
