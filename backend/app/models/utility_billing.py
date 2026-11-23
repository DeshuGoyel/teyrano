"""Post-Possession NRI Utility & Municipality Tax Auto-Debit Model (Slice S56).

Tracks recurring utility accounts, civic assessments, and payment clearance mandates.
Strict honesty doctrine: Teyrano provides billing aggregation and schedule reminders;
payments are processed via licensed banking bill-pay / BBPS / direct debit mandates.
"""
from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Column, String, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base


class PropertyUtilityAccountRecord(Base):
    """Utility or municipality tax provider account associated with a property."""

    __tablename__ = "property_utility_accounts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id"), nullable=False, index=True)
    property_id = Column(String(36), ForeignKey("properties.id"), nullable=False, index=True)
    owner_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    utility_type = Column(String(64), nullable=False)  # electricity, water, municipality_tax, broadband, gas
    provider_name = Column(String(255), nullable=False)  # DEWA, Adani Electricity, BESCOM, Dubai Municipality Housing, BBMP
    account_consumer_number = Column(String(128), nullable=False)
    billing_cycle = Column(String(32), nullable=False, default="monthly")
    mandate_bank = Column(String(128), nullable=True)
    mandate_status = Column(String(32), nullable=False, default="active")  # active, paused, pending_setup

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    bills = relationship(
        "UtilityBillItemRecord",
        back_populates="account",
        cascade="all, delete-orphan",
        order_by="UtilityBillItemRecord.due_date.desc()",
    )


class UtilityBillItemRecord(Base):
    """Individual utility bill or civic assessment charge."""

    __tablename__ = "property_utility_bills"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid4()))
    account_id = Column(String(36), ForeignKey("property_utility_accounts.id"), nullable=False, index=True)
    bill_period = Column(String(64), nullable=False)
    amount_local = Column(Float, nullable=False)
    currency_local = Column(String(10), nullable=False, default="INR")
    amount_converted = Column(Float, nullable=True)
    currency_converted = Column(String(10), nullable=True)
    due_date = Column(String(32), nullable=False)
    status = Column(String(32), nullable=False, default="unpaid")  # unpaid, scheduled, paid, overdue
    payment_clearance_ref = Column(String(128), nullable=True)
    paid_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    account = relationship("PropertyUtilityAccountRecord", back_populates="bills")
