"""Deal room domain models for the Teyrano real estate platform.

Covers offers, deal rooms, participants, milestones, documents,
and deal-room messaging/collaboration.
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
    Integer,
    Float,
    Enum as SQLEnum,
    JSON,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
import enum
from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class DealStage(str, enum.Enum):
    OFFER_SUBMITTED = "offer_submitted"
    EARNEST_MONEY = "earnest_money"
    LEGAL_VERIFICATION = "legal_verification"
    LOAN_PROCESSING = "loan_processing"
    REGISTRATION = "registration"
    POSSESSION = "possession"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    DISPUTED = "disputed"


class OfferStatus(str, enum.Enum):
    PENDING = "pending"
    ACCEPTED = "accepted"
    COUNTERED = "countered"
    REJECTED = "rejected"
    EXPIRED = "expired"
    WITHDRAWN = "withdrawn"


class MilestoneStatus(str, enum.Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    BLOCKED = "blocked"
    SKIPPED = "skipped"


class EscrowMilestoneKey(str, enum.Enum):
    DEPOSIT_INITIATED = "deposit_initiated"
    PARTNER_KYC_APPROVED = "partner_kyc_approved"
    FUNDS_IN_PARTNER_VAULT = "funds_in_partner_vault"
    TITLE_TRANSFER_EXECUTED = "title_transfer_executed"
    DISBURSED = "disbursed"


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class Offer(Base):
    __tablename__ = "offers"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    listing_id = Column(String(36), ForeignKey("listings.id", ondelete="CASCADE"), nullable=False)
    buyer_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    agent_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    offer_amount = Column(Float, nullable=False)
    currency = Column(String(10), nullable=False)
    conditions = Column(JSON, nullable=True)  # list of subject-to clauses
    financing_type = Column(String(20), nullable=True)  # cash / mortgage / mixed
    mortgage_pre_approval = Column(Boolean, default=False, nullable=False)
    earnest_money_amount = Column(Float, nullable=True)
    validity_hours = Column(Integer, default=72, nullable=False)
    status = Column(SQLEnum(OfferStatus), default=OfferStatus.PENDING, nullable=False)
    counter_offer_id = Column(String(36), ForeignKey("offers.id", ondelete="SET NULL"), nullable=True)
    response_note = Column(Text, nullable=True)
    submitted_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    responded_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    listing = relationship("Listing", back_populates="offers")
    buyer = relationship("User", foreign_keys=[buyer_id])
    agent = relationship("User", foreign_keys=[agent_id])
    counter_offer = relationship("Offer", remote_side="Offer.id", foreign_keys=[counter_offer_id])
    deal_rooms = relationship("DealRoom", back_populates="offer")


class DealRoom(Base):
    __tablename__ = "deal_rooms"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    listing_id = Column(String(36), ForeignKey("listings.id", ondelete="CASCADE"), nullable=False)
    offer_id = Column(String(36), ForeignKey("offers.id", ondelete="SET NULL"), nullable=True)
    buyer_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    seller_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    current_stage = Column(SQLEnum(DealStage), default=DealStage.OFFER_SUBMITTED, nullable=False)
    agreed_price = Column(Float, nullable=False)
    currency = Column(String(10), nullable=False)
    earnest_money_amount = Column(Float, nullable=True)
    earnest_money_status = Column(String(20), nullable=True)  # pending/funded/released/refunded
    escrow_partner = Column(String(255), nullable=True)
    escrow_reference = Column(String(255), nullable=True)
    registration_date = Column(DateTime(timezone=True), nullable=True)
    possession_date = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    # Relationships
    listing = relationship("Listing", foreign_keys=[listing_id])
    offer = relationship("Offer", back_populates="deal_rooms")
    buyer = relationship("User", foreign_keys=[buyer_id])
    seller = relationship("User", foreign_keys=[seller_id])
    participants = relationship("DealParticipant", back_populates="deal_room", cascade="all, delete-orphan")
    milestones = relationship("DealMilestone", back_populates="deal_room", cascade="all, delete-orphan", order_by="DealMilestone.sort_order")
    escrow_milestones = relationship("DealEscrowMilestone", back_populates="deal_room", cascade="all, delete-orphan", order_by="DealEscrowMilestone.order_index")
    documents = relationship("DealDocument", back_populates="deal_room", cascade="all, delete-orphan")
    messages = relationship("DealMessage", back_populates="deal_room", cascade="all, delete-orphan", order_by="DealMessage.created_at")


class DealParticipant(Base):
    __tablename__ = "deal_participants"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(30), nullable=False)  # buyer/seller/buyer_agent/seller_agent/lawyer/banker/escrow/inspector/notary
    permissions = Column(JSON, nullable=True)
    joined_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)

    deal_room = relationship("DealRoom", back_populates="participants")
    user = relationship("User", foreign_keys=[user_id])


class DealMilestone(Base):
    __tablename__ = "deal_milestones"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    stage = Column(SQLEnum(DealStage), nullable=False)
    status = Column(SQLEnum(MilestoneStatus), default=MilestoneStatus.PENDING, nullable=False)
    assigned_to = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    due_date = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    completed_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    dependencies = Column(JSON, nullable=True)  # list of milestone IDs
    documents_required = Column(JSON, nullable=True)
    notes = Column(Text, nullable=True)
    sort_order = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    deal_room = relationship("DealRoom", back_populates="milestones")
    assignee = relationship("User", foreign_keys=[assigned_to])
    completer = relationship("User", foreign_keys=[completed_by])
    deal_documents = relationship("DealDocument", back_populates="milestone")


class DealDocument(Base):
    __tablename__ = "deal_documents"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False)
    milestone_id = Column(String(36), ForeignKey("deal_milestones.id", ondelete="SET NULL"), nullable=True)
    uploaded_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    document_type = Column(String(50), nullable=False)
    file_url = Column(Text, nullable=False)
    file_name = Column(String(500), nullable=False)
    file_size = Column(Integer, nullable=True)
    requires_signature = Column(Boolean, default=False, nullable=False)
    signed_by = Column(JSON, nullable=True)  # list of user IDs who signed
    signed_at = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(20), default="uploaded", nullable=False)  # uploaded/reviewed/approved/rejected
    reviewer_notes = Column(Text, nullable=True)
    is_confidential = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    deal_room = relationship("DealRoom", back_populates="documents")
    milestone = relationship("DealMilestone", back_populates="deal_documents")
    uploader = relationship("User", foreign_keys=[uploaded_by])


class DealMessage(Base):
    __tablename__ = "deal_messages"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False)
    sender_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    content = Column(Text, nullable=False)
    message_type = Column(String(30), default="text", nullable=False)  # text/system/document/milestone_update
    is_ai_generated = Column(Boolean, default=False, nullable=False)
    metadata_json = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    deal_room = relationship("DealRoom", back_populates="messages")
    sender = relationship("User", foreign_keys=[sender_id])


class DealEscrowMilestone(Base):
    __tablename__ = "deal_escrow_milestones"
    __table_args__ = (
        UniqueConstraint("deal_room_id", "milestone_key", name="uq_deal_escrow_milestone"),
    )

    id = Column(String(36), primary_key=True, default=generate_uuid)
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    milestone_key = Column(String(50), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String(30), default="pending", nullable=False)  # pending/in_progress/completed/blocked
    partner_name = Column(String(255), nullable=True)
    partner_license = Column(String(100), nullable=True)
    partner_reference = Column(String(255), nullable=True)
    attested_by_role = Column(String(100), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    completed_by_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    order_index = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    deal_room = relationship("DealRoom", back_populates="escrow_milestones")
    completer = relationship("User", foreign_keys=[completed_by_user_id])

