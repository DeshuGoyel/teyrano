import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from app.core.database import Base


class GoldenVisaClearanceRecord(Base):
    __tablename__ = "golden_visa_clearance_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    jurisdiction = Column(String(50), default="uae_dubai", nullable=False)  # uae_dubai, uae_abu_dhabi
    qualifying_property_value_aed = Column(Float, default=2000000.0, nullable=False)
    mortgage_equity_paid_aed = Column(Float, default=2000000.0, nullable=False)
    investment_threshold_aed = Column(Float, default=2000000.0, nullable=False)
    is_eligible = Column(Boolean, default=True, nullable=False)

    dld_certificate_reference = Column(String(100), nullable=True)
    gdrfa_application_number = Column(String(100), nullable=True)
    medical_insurance_cleared = Column(Boolean, default=False, nullable=False)
    dependent_quota_count = Column(Integer, default=0, nullable=False)

    status = Column(String(50), default="pre_screening", nullable=False)  # pre_screening, dld_attested, gdrfa_submitted, approved_in_principle, visa_stamped, rejected
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT an immigration consultancy, government agency, or visa issuance authority. 10-Year Real Estate Golden Visa pre-clearances, property equity verifications, and residence permits are evaluated and approved exclusively by the General Directorate of Residency and Foreigners Affairs (GDRFA) and the Federal Authority for Identity, Citizenship, Customs and Port Security (ICP). Teyrano NEVER holds customer funds.",
        nullable=False,
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
