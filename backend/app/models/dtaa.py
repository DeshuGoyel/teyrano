"""Slice S51: Cross-Border Tax Treaty (DTAA) & Foreign Tax Credit (FTC) Optimizer Model"""
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, Boolean, DateTime, ForeignKey, Text
from app.core.database import Base


class DTAAReliefRecord(Base):
    __tablename__ = "dtaa_relief_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    property_id = Column(String(36), ForeignKey("properties.id", ondelete="CASCADE"), nullable=False, index=True)

    buyer_country = Column(String(10), nullable=False, default="AE")
    property_country = Column(String(10), nullable=False, default="IN")
    treaty_name = Column(String(200), nullable=False, default="India-UAE Double Tax Avoidance Agreement (DTAA)")
    applicable_article = Column(String(100), nullable=False, default="Article 13 (Capital Gains) & Article 6 (Immovable Property)")
    status = Column(String(50), nullable=False, default="draft")  # draft | trc_verified | form_10f_filed | relief_claimed

    domestic_tax_rate_pct = Column(Float, nullable=False, default=20.0)
    treaty_tax_rate_pct = Column(Float, nullable=False, default=10.0)
    effective_withholding_rate_pct = Column(Float, nullable=False, default=10.0)
    foreign_tax_credit_eligible = Column(Boolean, nullable=False, default=True)
    ftc_reporting_form = Column(String(100), nullable=False, default="IRS Form 1116 / Indian Form 67")

    trc_reference_no = Column(String(100), nullable=True)
    trc_valid_until = Column(String(50), nullable=True)
    form_10f_acknowledged = Column(Boolean, nullable=False, default=False)
    tax_sparing_clause_active = Column(Boolean, nullable=False, default=True)

    challan_reference_no = Column(String(100), nullable=True)
    challan_amount = Column(Float, nullable=True)
    challan_date = Column(String(50), nullable=True)
    statutory_notes = Column(Text, nullable=True)

    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
