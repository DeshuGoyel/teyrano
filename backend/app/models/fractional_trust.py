import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from app.core.database import Base


class FractionalTrustRecord(Base):
    __tablename__ = "fractional_trust_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    spv_name = Column(String(150), default="Teyrano DIFC SPV Ltd", nullable=False)
    jurisdiction = Column(String(50), default="ae_difc", nullable=False)  # ae_difc, in_gift_city, uk_spv
    trustee_name = Column(String(150), default="Apex Fund & Corporate Services Ltd", nullable=False)

    total_fractions = Column(Integer, default=100, nullable=False)
    fraction_price_usd = Column(Float, default=6000.0, nullable=False)
    investor_fraction_count = Column(Integer, default=15, nullable=False)
    investor_equity_share_pct = Column(Float, default=15.0, nullable=False)

    trust_deed_reference = Column(String(100), nullable=True)
    spv_registration_number = Column(String(100), nullable=True)
    trust_deed_sealed = Column(Boolean, default=False, nullable=False)

    status = Column(String(50), default="structuring", nullable=False)  # structuring, trustee_appointed, deed_executed, shares_issued
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a financial investment syndicate manager, corporate trust provider, or broker-dealer. Fractional equity structuring, trust declarations, and SPV share allotments are executed exclusively by licensed corporate trustees and statutory company registrars (DIFC / ROC GIFT City). Teyrano NEVER holds customer funds.",
        nullable=False,
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
