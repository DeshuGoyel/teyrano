"""Evidence-vault domain model for the Teyrano verification desk.

The 7-badge paralegal certificate is the trust primitive of the marketplace: a
buyer scans a QR and sees which registry checks (title deed, RERA/DLD,
encumbrance, tax, survey, e-KYC, escrow-eligibility) a property actually passed.
That only means something if the ledger is real and tamper-proof, so a
VerificationRecord is:

- persisted (not an in-process dict) and bound to a real ``properties.id`` —
  you cannot mint a certificate for a listing that does not exist;
- scoped to the workspace that owns the property, so one tenant can never edit
  another's evidence;
- written only by an authenticated actor, whose identity is stamped on every
  badge (never a self-declared ``auditor_name`` string from the request body);
- started with an EMPTY check set — nothing is pre-passed. A "fully verified"
  certificate is earned badge-by-badge, not fabricated at creation time.
"""

from datetime import datetime, timezone
import uuid
from sqlalchemy import (
    Column,
    String,
    Text,
    DateTime,
    Boolean,
    ForeignKey,
    JSON,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


# Canonical badge keys. overall_score only ever counts these seven, so a stray
# key can never inflate a property toward "fully verified".
BADGE_KEYS = (
    "check_1", "check_2", "check_3", "check_4",
    "check_5", "check_6", "check_7",
)
TOTAL_BADGES = len(BADGE_KEYS)


def empty_checks() -> dict:
    return {}


def empty_documents() -> list:
    return []


class VerificationRecord(Base):
    __tablename__ = "verification_records"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    # One authoritative ledger per property.
    property_id = Column(
        String(36), ForeignKey("properties.id", ondelete="CASCADE"),
        nullable=False, unique=True, index=True,
    )
    # Tenancy anchor: the workspace that owns the property. Derived server-side
    # from the property owner, never taken from the caller's body.
    workspace_id = Column(
        String(36), ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    # Snapshot of identity fields for rendering the certificate without joins.
    property_title = Column(String(500), nullable=True)
    city = Column(String(255), nullable=True)

    # in_review | fully_verified — recomputed from real badge state, never set
    # directly by a client.
    status = Column(String(20), default="in_review", nullable=False)
    # badge_key -> {passed, source, ref, auditor, auditor_id, notes, verified_at}
    checks = Column(JSON, default=empty_checks, nullable=False)
    # [{name, doc_type, sha256_hash, size_kb, storage_path, uploaded_at}]
    documents = Column(JSON, default=empty_documents, nullable=False)

    created_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    updated_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    property = relationship("Property", foreign_keys=[property_id])
    workspace = relationship("Workspace", foreign_keys=[workspace_id])
    creator = relationship("User", foreign_keys=[created_by])
    updater = relationship("User", foreign_keys=[updated_by])

    # -- derived helpers -----------------------------------------------------
    def passed_badges(self) -> int:
        """Count only the seven canonical badges that are truthy-passed."""
        checks = self.checks or {}
        return sum(1 for key in BADGE_KEYS if checks.get(key, {}).get("passed"))

    def is_fully_verified(self) -> bool:
        return self.passed_badges() >= TOTAL_BADGES
