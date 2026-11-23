"""Cross-Border Currency Hedging & Forward Rate Lock Advisory Desk (Slice S58).

Simulates forward FX rates, basis point margins, and records indicative rate lock
agreements through licensed Authorised Dealer Category-I (AD-Cat-I) banking partners.
Honesty doctrine: Teyrano is a technology platform, NOT a forex broker or banking institution.
Rate locks are indicative contracts executed through licensed AD-Cat-I partners.
"""
from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Column, String, DateTime, Float, Integer, ForeignKey, Text
from app.core.database import Base


class CurrencyForwardRateLockRecord(Base):
    """Forward FX rate lock advisory record."""

    __tablename__ = "currency_forward_rate_locks"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id"), unique=True, nullable=False, index=True)
    property_id = Column(String(36), ForeignKey("properties.id"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    ad_bank_partner = Column(String(255), nullable=False, default="Standard Chartered / Emirates NBD AD-Cat-I")
    base_currency = Column(String(10), nullable=False, default="AED")
    target_currency = Column(String(10), nullable=False, default="INR")
    spot_fx_rate = Column(Float, nullable=False, default=22.85)
    forward_fx_rate = Column(Float, nullable=False, default=23.10)
    hedged_amount_base = Column(Float, nullable=False, default=0.0)
    target_payout_amount = Column(Float, nullable=False, default=0.0)
    tenor_days = Column(Integer, nullable=False, default=60)
    margin_bps = Column(Float, nullable=False, default=35.0)
    expiry_date = Column(String(32), nullable=False)
    lock_status = Column(String(64), nullable=False, default="indicative_quote")  # indicative_quote, rate_locked, matured, cancelled
    mandate_ref = Column(String(128), nullable=False)
    notes = Column(Text, nullable=True)
    locked_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
