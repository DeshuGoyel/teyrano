import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from app.core.database import Base


class DualCitizenProbateRecord(Base):
    __tablename__ = "dual_citizen_probate_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    primary_citizenship = Column(String(50), default="in_india", nullable=False)
    secondary_citizenship = Column(String(50), default="ae_uae", nullable=False)
    probate_jurisdiction = Column(String(50), default="difc_wills_court", nullable=False)  # difc_wills_court, adgm_courts, india_high_court

    estate_gross_value_usd = Column(Float, default=850000.0, nullable=False)
    estimated_stamp_duty_usd = Column(Float, default=17000.0, nullable=False)  # e.g. 2% statutory probate filing fee
    applicable_treaty = Column(String(100), default="India-UAE Bilateral Investment Treaty & Judicial Enforcement Protocol", nullable=False)

    probate_grant_reference = Column(String(100), nullable=True)
    testamentary_executor_name = Column(String(150), default="Emirates Trustee & Fiduciary Corp", nullable=False)
    apostilled_death_cert_ref = Column(String(100), nullable=True)
    letters_of_administration_issued = Column(Boolean, default=False, nullable=False)
    statutory_stamp_duty_cleared = Column(Boolean, default=False, nullable=False)

    status = Column(String(50), default="dossier_compilation", nullable=False)  # dossier_compilation, judicial_filing, hearing_scheduled, probate_granted
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a legal probate registry, succession court, or executor fiduciary. Cross-border probate grants, letters of administration, and estate stamp duty assessments are issued exclusively by sovereign judicial probate registries (DIFC Courts / High Courts of India). Teyrano NEVER holds customer funds.",
        nullable=False,
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
