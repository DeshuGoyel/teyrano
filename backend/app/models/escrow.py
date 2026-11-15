"""Workspace-scoped record model for payment and escrow workflow state.

Creating a hold row does not route a payment, connect an escrow provider, or
establish custody of funds. Names, references, and status changes in this model
are platform records, not proof of an external payment or partner-held balance.
Because the rows carry buyer PII and gate financial-state transitions, each hold
is bound to its buyer and workspace and updates are attributed to an authenticated
user rather than a self-declared role string.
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
    Float,
    Enum as SQLEnum,
    JSON,
)
from sqlalchemy.orm import relationship
import enum
from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class EscrowStatus(str, enum.Enum):
    LOCKED = "locked_in_escrow"
    RELEASED = "released_to_seller"
    REFUNDED = "refunded_to_buyer"


# The 7 registry checks start UNVERIFIED. They are only flipped by a real
# verification workflow (see the verifications router) — never pre-set true at
# hold creation, which would be a fabricated guarantee.
def unverified_conditions() -> dict:
    return {
        "check_1_title_deed": False,
        "check_2_rera_dld": False,
        "check_3_non_encumbrance": False,
        "check_4_municipal_tax": False,
        "check_5_physical_survey": False,
        "check_6_kyc": False,
        "check_7_escrow_approved": False,
        "both_parties_signed": False,
    }


class EscrowHold(Base):
    __tablename__ = "escrow_holds"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    # User-supplied deal/property references. These plain strings do not imply a
    # connection to an escrow partner's external system.
    deal_id = Column(String(120), unique=True, nullable=False, index=True)
    property_id = Column(String(120), nullable=True)
    buyer_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default="INR", nullable=False)
    status = Column(SQLEnum(EscrowStatus), default=EscrowStatus.LOCKED, nullable=False)
    escrow_partner = Column(String(255), nullable=True)
    reference_id = Column(String(120), nullable=False)
    payment_verified = Column(Boolean, default=False, nullable=False)
    payment_id = Column(String(255), nullable=True)
    # Gateway linkage so an inbound, signature-verified webhook can be matched
    # back to this hold. Persisted at order creation; the gateway becomes the
    # source of truth for "the deposit was actually paid".
    gateway = Column(String(32), nullable=True)
    gateway_order_id = Column(String(120), nullable=True, index=True)
    conditions = Column(JSON, default=unverified_conditions, nullable=False)
    released_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    release_reason = Column(Text, nullable=True)
    refund_reason = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    buyer = relationship("User", foreign_keys=[buyer_id])
    workspace = relationship("Workspace")
    releaser = relationship("User", foreign_keys=[released_by])
