"""Digital Tenant Onboarding & Municipal Tenancy Registration Desk (Slice S59).

Post-closing lease drafting, security deposit escrow tracking, and statutory
e-Ejari (Dubai DLD) or State IGR/BBMP municipal tenancy registration submission.
Honesty doctrine: Teyrano provides contract scaffolding and API transmission dossiers;
statutory tenancy registration remains certified by local municipal registries.
"""
from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Column, String, DateTime, Float, ForeignKey, Text
from app.core.database import Base


class DigitalTenancyRegistrationRecord(Base):
    """Digital tenancy lease and municipal registration record."""

    __tablename__ = "digital_tenancy_registrations"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id"), unique=True, nullable=False, index=True)
    property_id = Column(String(36), ForeignKey("properties.id"), nullable=False, index=True)
    landlord_user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    tenant_name = Column(String(255), nullable=False)
    tenant_national_id_or_passport = Column(String(128), nullable=False)
    tenant_email = Column(String(255), nullable=False)
    tenant_phone = Column(String(64), nullable=False)
    lease_start_date = Column(String(32), nullable=False)
    lease_end_date = Column(String(32), nullable=False)
    annual_rent_amount = Column(Float, nullable=False, default=0.0)
    security_deposit_amount = Column(Float, nullable=False, default=0.0)
    currency = Column(String(10), nullable=False, default="AED")
    ejari_or_municipal_system = Column(String(128), nullable=False, default="DUBAI_REST_E_EJARI")
    municipal_contract_number = Column(String(128), nullable=True)
    registration_status = Column(String(64), nullable=False, default="draft")  # draft, signed_by_parties, submitted_to_portal, ejari_certificate_issued
    deposit_custody_status = Column(String(64), nullable=False, default="pending")  # pending, held_in_licensed_deposit_scheme, released
    certificate_ref = Column(String(128), nullable=True)
    notes = Column(Text, nullable=True)
    registered_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
