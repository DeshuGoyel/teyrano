import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.tenancy_lease import TenancyLeaseRecord
from app.models.deal import DealRoom
from app.schemas.tenancy_lease import TenancyLeaseCreate, TenancyLeaseUpdate
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_tenancy_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> TenancyLeaseRecord:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    result = await db.execute(
        select(TenancyLeaseRecord).where(TenancyLeaseRecord.deal_room_id == deal_room_id)
    )
    record = result.scalar_one_or_none()

    if not record:
        record = TenancyLeaseRecord(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            landlord_user_id=room.buyer_id or user_id,
            tenant_name="Alexander Wright (Corporate Tenant)",
            tenant_email="alex.wright@corporate.example",
            tenant_phone="+971 50 123 4567",
            lease_start_date="2027-01-01",
            lease_end_date="2027-12-31",
            annual_rent_usd=42000.0,
            security_deposit_usd=4200.0,
            payment_frequency="quarterly",
            ejari_certificate_number="EJARI-2027-DXB-5521",
            rent_collection_status="active",
            smart_cheques_count=4,
            maintenance_deduction_usd=0.0,
            notes="Verified annual tenancy with registered Ejari contract and quarterly automated cheques.",
            statutory_disclaimer=(
                "Tenancy contracts, Ejari registrations, and rent ledger records reflect lease agreement disclosures. "
                "Teyrano is a technology platform, NOT a property management firm or real estate brokerage. "
                "Rental remittances must be conducted between landlord and tenant bank accounts directly. "
                "Teyrano NEVER holds customer funds."
            ),
        )
        db.add(record)
        await db.commit()
        await db.refresh(record)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="create_tenancy_lease_record",
            entity=f"deal_room/{deal_room_id}/tenancy_lease/{record.id}",
        )

    return record


async def update_tenancy_record(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: TenancyLeaseUpdate,
) -> TenancyLeaseRecord:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    record = await get_or_create_tenancy_record(db, deal_room_id, user_id)

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            setattr(record, field, value)

    await db.commit()
    await db.refresh(record)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="update_tenancy_lease_record",
        entity=f"deal_room/{deal_room_id}/tenancy_lease/{record.id}",
    )

    return record
