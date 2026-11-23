import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, Float, ForeignKey, String, Text
from ..core.database import Base

class TaxResidencyRecord(Base):
    __tablename__ = "tax_residency_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    fiscal_year = Column(String(20), nullable=False, default="2026-2027")
    origin_country = Column(String(10), nullable=False, default="IN")
    target_tax_country = Column(String(10), nullable=False, default="AE")
    trc_certificate_number = Column(String(100), nullable=True)
    form_10f_filing_number = Column(String(100), nullable=True)
    form_10f_status = Column(String(50), nullable=False, default="verified")
    uae_fta_approval_number = Column(String(100), nullable=True)
    dtaa_treaty_article = Column(String(100), nullable=False, default="Article 13 - Capital Gains & Immovable Property")
    statutory_withholding_rate_pct = Column(Float, nullable=False, default=20.0)
    dtaa_relief_rate_pct = Column(Float, nullable=False, default=0.0)
    net_tax_saved_usd = Column(Float, nullable=False, default=30000.0)

    status = Column(String(50), nullable=False, default="approved")
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        nullable=False,
        default=(
            "Tax Residency Certificate (TRC) validation and Form 10F filings represent treaty compliance coordination. "
            "Teyrano is a technology platform, NOT a chartered tax adviser or government tax authority. "
            "DTAA treaty relief and withholding tax credits are subject to final assessment by relevant tax authorities. "
            "Teyrano NEVER holds customer funds."
        ),
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
