"""Automated Digital PoA Video KYC & Notary Timestamping Model (Slice S55).

Records video identity verification and remote notary accreditation artifacts.
Strict honesty doctrine: Teyrano records verification artifacts and hash proofs;
statutory notarization is executed before licensed notary publics / embassy consulates.
"""
from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Column, String, DateTime, Float, ForeignKey, Text
from app.core.database import Base


class PoAVideoKYCRecord(Base):
    """Video KYC verification and accredited remote notary record for Special PoA."""

    __tablename__ = "poa_video_kyc_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid4()))
    attestation_workflow_id = Column(
        String(64),
        unique=True,
        nullable=False,
        index=True,
    )
    deal_room_id = Column(String(36), nullable=True, index=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    status = Column(String(32), nullable=False, default="pending")  # pending, session_completed, verified_by_notary, rejected
    session_reference = Column(String(128), nullable=False)
    liveliness_score = Column(Float, nullable=False, default=0.0)
    id_face_match_confidence = Column(Float, nullable=False, default=0.0)
    geo_hash = Column(String(64), nullable=False)
    video_checksum_sha256 = Column(String(64), nullable=False)
    notary_accreditation_number = Column(String(128), nullable=True)
    notary_timestamp = Column(DateTime(timezone=True), nullable=True)
    statutory_seal = Column(String(128), nullable=False, default="NOTARY_CONSULAR_SEAL_V1")
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
