import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from app.core.database import Base


class OwnershipPartitionRecord(Base):
    __tablename__ = "ownership_partition_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    initiator_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    property_title_ref = Column(String(100), nullable=False)
    ownership_structure = Column(String(50), default="tenancy_in_common", nullable=False)  # tenancy_in_common, joint_tenancy, undivided_family_share
    co_owners_count = Column(Integer, default=2, nullable=False)
    share_distribution_json = Column(Text, default='{"owner_1_pct": 50, "owner_2_pct": 50}', nullable=False)

    partition_type = Column(String(50), default="partner_buyout", nullable=False)  # amicable_settlement, partner_buyout, court_partition_filing
    agreed_buyout_valuation_usd = Column(Float, default=450000.0, nullable=False)
    buyout_escrow_deposit_usd = Column(Float, default=45000.0, nullable=False)
    exit_party_name = Column(String(150), nullable=False)
    settlement_agreement_ref = Column(String(100), nullable=True)

    status = Column(String(50), default="deliberation", nullable=False)  # deliberation, settlement_drafted, buyout_funded, partition_registered
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a family court, legal counsel, or real estate valuation authority. Joint property partition agreements and partner buyout terms must be executed by all registered co-owners and validated before the jurisdictional land registry. Teyrano NEVER holds customer funds.",
        nullable=False
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
