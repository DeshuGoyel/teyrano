"""
Slice S48: Capital Gains Tax (CGT) & Repatriation (Form 15CA/CB) Desk Model
"""
import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    String,
    Float,
    Integer,
    Boolean,
    DateTime,
    Date,
    ForeignKey,
    Text,
)
from app.core.database import Base


class RepatriationDeskRecord(Base):
    __tablename__ = "repatriation_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(
        String(36),
        ForeignKey("deal_rooms.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    property_id = Column(
        String(36),
        ForeignKey("properties.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    owner_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Lifecycle status: draft, ca_certification_pending, form_15ca_filed, bank_cleared, remitted
    status = Column(String(50), nullable=False, default="draft")
    currency = Column(String(10), nullable=False, default="INR")

    # Acquisition and Sale Valuation
    acquisition_date = Column(Date, nullable=True)
    acquisition_cost = Column(Float, nullable=False, default=0.0)
    sale_date = Column(Date, nullable=True)
    projected_sale_price = Column(Float, nullable=False, default=0.0)

    # Tax computation
    holding_period_months = Column(Integer, nullable=False, default=0)
    is_long_term = Column(Boolean, nullable=False, default=False)
    estimated_capital_gain = Column(Float, nullable=False, default=0.0)
    applicable_tax_rate_pct = Column(Float, nullable=False, default=12.5)
    estimated_cgt_amount = Column(Float, nullable=False, default=0.0)
    section_195_tds_pct = Column(Float, nullable=False, default=20.0)

    # Statutory Compliance: Form 15CB (CA Certificate)
    form_15cb_ca_name = Column(String(200), nullable=True)
    form_15cb_udin = Column(String(50), nullable=True)
    form_15cb_cert_date = Column(Date, nullable=True)

    # Statutory Compliance: Form 15CA (Taxpayer Undertaking)
    form_15ca_ack_number = Column(String(100), nullable=True)
    form_15ca_filing_date = Column(Date, nullable=True)

    # Authorized Dealer (AD) Bank & Remittance Details
    ad_bank_name = Column(String(150), nullable=True)
    ad_bank_branch = Column(String(150), nullable=True)
    remittance_currency = Column(String(10), nullable=False, default="USD")
    remittance_amount_fc = Column(Float, nullable=False, default=0.0)
    remittance_fx_rate = Column(Float, nullable=False, default=0.0)

    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
