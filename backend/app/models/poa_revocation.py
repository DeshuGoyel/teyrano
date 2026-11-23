import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, Text
from app.core.database import Base


class PoaRevocationRecord(Base):
    __tablename__ = "poa_revocation_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    principal_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    attorney_name = Column(String(150), nullable=False)
    original_poa_registration_number = Column(String(100), nullable=False)
    revocation_reason = Column(String(100), default="transaction_completed", nullable=False)
    jurisdiction = Column(String(50), default="dubai_and_india", nullable=False)

    notary_revocation_ref = Column(String(100), nullable=True)
    embassy_attestation_ref = Column(String(100), nullable=True)
    mofa_cancellation_number = Column(String(100), nullable=True)
    registry_notice_served = Column(Boolean, default=False, nullable=False)

    status = Column(String(50), default="drafting", nullable=False)  # drafting, notarized, registry_notified, fully_cancelled
    effective_date = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a public notary, diplomatic embassy, or land registration authority. Revocation of a Power of Attorney requires formal deed execution, jurisdictional gazette notification, and official cancellation recorded with the competent land registry. Teyrano NEVER holds customer funds.",
        nullable=False
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
