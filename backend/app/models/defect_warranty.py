import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from app.core.database import Base


class DefectWarrantyRecord(Base):
    __tablename__ = "defect_warranty_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    contractor_name = Column(String(150), default="Arabtec Construction LLC", nullable=False)
    decennial_liability_years = Column(Integer, default=10, nullable=False)
    statutory_regime = Column(String(50), default="uae_civil_code_art880", nullable=False)  # uae_civil_code_art880, india_rera_sec14, uk_defective_premises

    retention_escrow_amount_usd = Column(Float, default=30000.0, nullable=False)
    retention_pct = Column(Float, default=5.0, nullable=False)
    defects_liability_end_date = Column(String(50), default="2027-11-24", nullable=False)

    snagging_audit_cleared = Column(Boolean, default=False, nullable=False)
    retention_released = Column(Boolean, default=False, nullable=False)
    warranty_certificate_number = Column(String(100), nullable=True)
    escrow_retention_release_ref = Column(String(100), nullable=True)

    status = Column(String(50), default="active_liability", nullable=False)  # active_liability, inspection_pending, defects_rectified, retention_released
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a structural engineering firm, warranty insurer, or retention escrow depository. Decennial liability assessments and retention fund disbursements are governed exclusively by certified structural auditors and licensed project escrow banks. Teyrano NEVER holds customer funds.",
        nullable=False,
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
