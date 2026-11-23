"""Slice S49: Cross-Border Estate Succession & Will Registration Desk Model"""
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, Integer, Boolean, DateTime, Date, ForeignKey, Text
from app.core.database import Base


class EstateSuccessionRecord(Base):
    __tablename__ = "estate_succession_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    property_id = Column(String(36), ForeignKey("properties.id", ondelete="CASCADE"), nullable=False, index=True)
    owner_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    status = Column(String(50), nullable=False, default="draft")  # draft | will_drafted | registered_with_authority | probate_ready
    jurisdiction = Column(String(50), nullable=False, default="AE_DIFC")  # AE_DIFC | IN_SUB_REGISTRAR | GB_PROBATE | US_ESTATE
    registry_authority = Column(String(150), nullable=False, default="DIFC Wills Service Centre")
    will_registration_ref = Column(String(100), nullable=True)
    registration_date = Column(Date, nullable=True)

    primary_beneficiary_name = Column(String(200), nullable=True)
    primary_beneficiary_relationship = Column(String(100), nullable=True)
    primary_beneficiary_allocation_pct = Column(Float, nullable=False, default=100.0)

    contingent_beneficiary_name = Column(String(200), nullable=True)
    contingent_beneficiary_allocation_pct = Column(Float, nullable=False, default=0.0)

    executor_name = Column(String(200), nullable=True)
    executor_contact = Column(String(200), nullable=True)
    custody_location = Column(String(255), nullable=True)

    witness_count = Column(Integer, nullable=False, default=0)
    is_notarized = Column(Boolean, nullable=False, default=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
