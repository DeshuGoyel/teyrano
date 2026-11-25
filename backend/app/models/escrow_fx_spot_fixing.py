import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, String, Text
from app.core.database import Base


class EscrowFxSpotFixingRecord(Base):
    __tablename__ = "escrow_fx_spot_fixing_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    source_currency = Column(String(10), default="INR", nullable=False)
    settlement_currency = Column(String(10), default="AED", nullable=False)
    fx_counterparty_bank = Column(String(150), default="Standard Chartered Cross-Border FX Desk", nullable=False)

    escrow_notional_source_amount = Column(Float, default=75000000.0, nullable=False)
    spot_fixing_rate = Column(Float, default=22.95, nullable=False)
    locked_settlement_amount = Column(Float, default=3267973.86, nullable=False)
    variance_reserve_buffer_pct = Column(Float, default=1.5, nullable=False)

    fx_deal_ticket_reference = Column(String(100), nullable=True)
    lrs_swift_mt103_ref = Column(String(100), nullable=True)
    spot_rate_locked = Column(Boolean, default=False, nullable=False)
    swift_settlement_dispatched = Column(Boolean, default=False, nullable=False)

    status = Column(String(50), default="quote_requested", nullable=False)  # quote_requested, spot_locked, lrs_remittance_initiated, settlement_confirmed
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a licensed foreign exchange dealer, AD-Category-I bank, or escrow custodian. Multi-currency spot fixings, forward hedges, and SWIFT MT103 settlements are executed exclusively by regulated banking counterparties and licensed escrow trustees. Teyrano NEVER holds customer funds.",
        nullable=False,
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
