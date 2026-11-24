import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, Text
from app.core.database import Base


class RemotePoARecord(Base):
    __tablename__ = "remote_poa_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    principal_name = Column(String(150), nullable=False)
    attorney_name = Column(String(150), nullable=False)
    poa_scope = Column(String(50), default="specific_purchase", nullable=False)  # specific_purchase, deed_registration_only, mortgage_execution, property_management
    notarization_jurisdiction = Column(String(50), default="uae_digital_notary", nullable=False)  # uae_digital_notary, india_e_notary, uk_fco

    notary_public_reference = Column(String(100), nullable=True)
    apostille_sticker_number = Column(String(100), nullable=True)
    mofa_digital_stamp_id = Column(String(100), nullable=True)
    video_session_scheduled = Column(Boolean, default=False, nullable=False)
    notarization_completed = Column(Boolean, default=False, nullable=False)

    status = Column(String(50), default="draft", nullable=False)  # draft, video_notarization_pending, notarized, apostilled_mea, mofa_attested, revoked
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a law firm, notary public, or consular attestation mission. Cross-border digital powers of attorney, remote video notarizations, MEA apostille certifications, and MoFA electronic attestations are executed directly by certified notaries and sovereign foreign affairs ministries. Teyrano NEVER holds customer funds.",
        nullable=False,
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
