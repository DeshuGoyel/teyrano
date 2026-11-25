import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from app.core.database import Base


class FamilyOfficeGovernanceRecord(Base):
    __tablename__ = "family_office_governance_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    family_office_name = Column(String(150), default="Al Zahrani & Singhania Global Heritage SFO", nullable=False)
    holding_jurisdiction = Column(String(50), default="difc_family_office", nullable=False)  # difc_family_office, adgm_family_business, singapore_vcc
    statutory_license_number = Column(String(100), default="FO-REG-DIFC-2026-119", nullable=False)

    portfolio_properties_count = Column(Integer, default=6, nullable=False)
    aggregate_holding_equity_usd = Column(Float, default=12500000.0, nullable=False)
    cross_border_beneficiaries_count = Column(Integer, default=4, nullable=False)

    charter_document_ref = Column(String(100), nullable=True)
    supervisory_council_chair = Column(String(150), default="Karan Singhania", nullable=False)
    statutory_audit_firm = Column(String(150), default="PricewaterhouseCoopers ME", nullable=False)
    governance_charter_ratified = Column(Boolean, default=False, nullable=False)
    kyc_fatca_crs_cleared = Column(Boolean, default=True, nullable=False)

    status = Column(String(50), default="charter_drafting", nullable=False)  # charter_drafting, council_review, charter_ratified, regulatory_stamped
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a licensed single-family office fiduciary, corporate secretarial manager, or wealth custodian. Family business charters, multi-jurisdiction holding trust deeds, and statutory asset segregations are administered exclusively by regulated corporate services providers and registered financial center authorities (DIFC / ADGM / MAS). Teyrano NEVER holds customer funds.",
        nullable=False,
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
