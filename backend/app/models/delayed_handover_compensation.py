import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from app.core.database import Base


class DelayedHandoverCompensationRecord(Base):
    __tablename__ = "delayed_handover_compensation_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    contractual_completion_date = Column(String(50), default="2025-12-31", nullable=False)
    projected_actual_handover_date = Column(String(50), default="2026-11-24", nullable=False)
    delay_months = Column(Integer, default=11, nullable=False)

    statutory_penal_rate_annual_pct = Column(Float, default=9.0, nullable=False)  # e.g. RERA MCLR+2% or standard 9% per annum
    purchase_price_base_usd = Column(Float, default=500000.0, nullable=False)
    accumulated_compensation_usd = Column(Float, default=41250.0, nullable=False)  # (500000 * 0.09 * (11/12))

    rera_notice_reference = Column(String(100), default="RERA-COMP-DXB-2026-881", nullable=False)
    escrow_retention_depository_bank = Column(String(150), default="Mashreq Bank Escrow Div", nullable=False)
    developer_settlement_acknowledged = Column(Boolean, default=False, nullable=False)
    compensation_disbursed_to_buyer = Column(Boolean, default=False, nullable=False)

    status = Column(String(50), default="claim_lodged", nullable=False)  # claim_lodged, conciliation_pending, statutory_award_issued, settlement_credited
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a real estate regulatory tribunal, statutory arbiter, or compensation escrow agent. Delayed completion liquidated damages, RERA penal interest awards, and escrow offsets are governed exclusively by real estate regulatory authorities (RERA / DLD / MahaRERA). Teyrano NEVER holds customer funds.",
        nullable=False,
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
