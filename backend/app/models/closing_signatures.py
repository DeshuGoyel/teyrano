from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship

from app.core.database import Base
from app.models.models import generate_uuid, utc_now


class ClosingDeedExecution(Base):
    """Closing Deed Execution and Statutory Stamping session for a Deal Room."""
    __tablename__ = "closing_deed_executions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    deed_title = Column(String(255), default="Contract of Sale & Conveyance Agreement", nullable=False)
    status = Column(String(30), default="draft", nullable=False)  # draft, pending_signatures, signed, registered
    envelope_id = Column(String(100), nullable=True)

    # Statutory e-Stamp duty details
    e_stamp_certificate_no = Column(String(100), nullable=True)
    stamp_duty_amount = Column(Float, nullable=True)
    currency = Column(String(10), default="INR", nullable=False)
    e_stamp_verified_at = Column(DateTime(timezone=True), nullable=True)
    e_stamp_challan_ref = Column(String(100), nullable=True)

    # Remote Online Notary (RON) / Attestation session
    notary_session_id = Column(String(100), nullable=True)
    notary_name = Column(String(255), nullable=True)
    notary_license_no = Column(String(100), nullable=True)
    notary_status = Column(String(30), default="not_scheduled", nullable=False)  # not_scheduled, scheduled, identity_verified, attested
    notary_attested_at = Column(DateTime(timezone=True), nullable=True)

    execution_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    deal_room = relationship("DealRoom")
    signers = relationship("ClosingDeedSigner", back_populates="execution", cascade="all, delete-orphan", order_by="ClosingDeedSigner.created_at")


class ClosingDeedSigner(Base):
    """Signer slot for digital deed closing execution."""
    __tablename__ = "closing_deed_signers"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    execution_id = Column(String(36), ForeignKey("closing_deed_executions.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(50), nullable=False)  # buyer, seller, escrow_agent, conveyancer
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    signer_name = Column(String(255), nullable=False)
    signer_email = Column(String(255), nullable=False)
    status = Column(String(30), default="pending", nullable=False)  # pending, signed, declined
    signing_method = Column(String(50), nullable=True)  # docusign_ref, uae_pass, aadhaar_esign, digital_token
    signature_ref = Column(String(255), nullable=True)
    signed_at = Column(DateTime(timezone=True), nullable=True)
    ip_hash = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    execution = relationship("ClosingDeedExecution", back_populates="signers")
    user = relationship("User", foreign_keys=[user_id])
