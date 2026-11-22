"""Slice S50: Cross-Border Digital Property Passport & Master Transaction Dossier Model"""
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text
from app.core.database import Base


class PropertyPassportRecord(Base):
    __tablename__ = "property_passport_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    property_id = Column(String(36), ForeignKey("properties.id", ondelete="CASCADE"), nullable=False, index=True)
    passport_number = Column(String(100), nullable=False, unique=True, index=True)
    status = Column(String(50), nullable=False, default="draft")  # draft | sealed | verified_by_authority | archived
    jurisdiction = Column(String(50), nullable=False, default="AE_DIFC")

    sha256_checksum = Column(String(64), nullable=False)
    generated_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    issued_to_name = Column(String(200), nullable=False)
    issued_to_id = Column(String(36), nullable=False)

    title_deed_ref = Column(String(150), nullable=True)
    verification_score = Column(Integer, nullable=False, default=100)
    closing_deed_ref = Column(String(150), nullable=True)
    estamp_certificate_no = Column(String(150), nullable=True)
    possession_certificate_no = Column(String(150), nullable=True)
    rental_lease_ref = Column(String(150), nullable=True)
    tax_repatriation_ref = Column(String(150), nullable=True)
    will_registration_ref = Column(String(150), nullable=True)
    audit_events_count = Column(Integer, nullable=False, default=0)
    custody_hash = Column(String(100), nullable=True)

    statutory_seal = Column(String(255), nullable=False, default="TEYRANO-IMMUTABLE-LEDGER-V1")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
