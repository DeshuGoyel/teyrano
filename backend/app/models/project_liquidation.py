import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, Float, ForeignKey, String, Text
from app.core.database import Base


class ProjectLiquidationRecord(Base):
    __tablename__ = "project_liquidation_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    investor_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    project_name = Column(String(150), nullable=False)
    developer_name = Column(String(100), nullable=False)
    rera_project_number = Column(String(50), nullable=False)
    cancellation_order_ref = Column(String(100), nullable=True)
    liquidation_committee = Column(String(150), default="Dubai Special Judicial Committee for Cancelled Projects", nullable=False)
    court_appointed_liquidator = Column(String(150), nullable=True)

    total_invested_amount_usd = Column(Float, default=0.0, nullable=False)
    approved_claim_amount_usd = Column(Float, default=0.0, nullable=False)
    liquidation_dividend_pct = Column(Float, default=0.0, nullable=False)
    claim_registration_number = Column(String(100), nullable=True)

    payout_status = Column(String(50), default="claim_lodged", nullable=False)  # claim_lodged, tribunal_verified, dividend_approved, dividend_paid
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a judicial liquidation committee, bankruptcy court, or insolvency practitioner. Project cancellation orders, creditor claim adjudications, and liquidation fund dividends are governed exclusively by competent Real Estate Courts and statutory Special Judicial Committees. Teyrano NEVER holds customer funds.",
        nullable=False
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
