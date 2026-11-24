import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, String, Text
from app.core.database import Base


class LeaseholdConversionRecord(Base):
    __tablename__ = "leasehold_conversion_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    jurisdiction = Column(String(50), default="dubai_dld", nullable=False)  # dubai_dld, india_dda, india_cidco, uk_leasehold
    current_tenure = Column(String(50), default="leasehold_99yr", nullable=False)  # leasehold_99yr, municipal_lease, usufruct_right
    target_tenure = Column(String(50), default="absolute_freehold", nullable=False)  # absolute_freehold, strata_freehold
    conversion_authority = Column(String(100), default="Dubai Land Department", nullable=False)
    application_reference = Column(String(100), nullable=True)

    land_premium_fee_usd = Column(Float, default=0.0, nullable=False)
    statutory_surcharge_pct = Column(Float, default=1.0, nullable=False)
    title_deed_number = Column(String(100), nullable=True)
    freehold_deed_issued = Column(Boolean, default=False, nullable=False)

    status = Column(String(50), default="draft", nullable=False)  # draft, authority_submitted, premium_calculated, surcharge_paid, freehold_issued, rejected
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a land registry, municipal development authority, or deed conveyance lawyer. Leasehold enfranchisement, statutory land premium computations, and freehold conversion deeds are adjudicated and issued strictly by the competent land department or municipal authority. Teyrano NEVER holds customer funds.",
        nullable=False,
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
