import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from app.core.database import Base


class DistressedLiquidationAuctionRecord(Base):
    __tablename__ = "distressed_liquidation_auction_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    liquidation_reason = Column(String(100), default="expat_repatriation_deadline", nullable=False)
    auction_platform_partner = Column(String(150), default="Emirates Auction & DLD Liquidation Desk", nullable=False)
    market_valuation_usd = Column(Float, default=900000.0, nullable=False)
    distressed_reserve_price_usd = Column(Float, default=720000.0, nullable=False)
    auction_window_days = Column(Integer, default=14, nullable=False)
    outstanding_mortgage_payoff_usd = Column(Float, default=320000.0, nullable=False)

    bank_liability_noc_reference = Column(String(100), nullable=True)
    sub_registrar_expedite_slot = Column(String(100), nullable=True)
    bank_debt_noc_cleared = Column(Boolean, default=False, nullable=False)
    auction_reserve_met = Column(Boolean, default=False, nullable=False)

    status = Column(String(50), default="reserve_appraisal", nullable=False)  # reserve_appraisal, auction_live, reserve_met, noc_cleared_settled
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a licensed auctioneer, distressed debt liquidator, or sub-registrar. Distressed property auctions, reserve price bids, and bank liability NOC settlements are conducted exclusively by licensed auction houses, mortgagee banks, and land registries. Teyrano NEVER holds customer funds.",
        nullable=False,
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
