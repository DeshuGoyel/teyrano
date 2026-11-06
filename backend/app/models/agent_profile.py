"""Agent/broker profiles, mandates, co-broking, subscriptions, and AI agent conversations
for the Property OS real estate platform.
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
)
from sqlalchemy.orm import relationship
import enum
from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class AgentTier(str, enum.Enum):
    FREE = "free"
    PRO = "pro"
    ELITE = "elite"
    ENTERPRISE = "enterprise"


class MandateStatus(str, enum.Enum):
    ACTIVE = "active"
    EXPIRED = "expired"
    REVOKED = "revoked"
    COMPLETED = "completed"


class ConversationMode(str, enum.Enum):
    SEARCH = "search"
    VALUATION = "valuation"
    NEGOTIATION = "negotiation"
    DOCUMENT_REVIEW = "document_review"
    GENERAL = "general"
    ONBOARDING = "onboarding"


class AgentActionStatus(str, enum.Enum):
    """Lifecycle of an AI-agent-proposed action.

    The core safety invariant: a proposed action is NEVER executed until a
    human moves it out of PENDING via explicit approval. EXECUTED/FAILED are
    only reachable through the approve path."""
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    EXECUTED = "executed"
    FAILED = "failed"


class AgentApplicationStatus(str, enum.Enum):
    """Lifecycle of a public founding-seat application. It is a inbound
    lead, not an account: nothing here grants platform access, and a row cannot
    mark itself accepted - only a platform admin's write moves it past NEW."""
    NEW = "new"
    CONTACTED = "contacted"
    ACCEPTED = "accepted"
    REJECTED = "rejected"


class AgentApplication(Base):
    """A founding-seat application from the public funnel.

    Deliberately anonymous: there is no ``user_id`` foreign key, because a
    person applying for a founding seat has not registered and may never do so.
    The row records only what they volunteered and a server-stamped received
    time; the honeypot ``website`` field the public form carries is never
    stored on this model at all."""
    __tablename__ = "agent_applications"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    full_name = Column(String(255), nullable=False)
    agency = Column(String(255), nullable=True)
    email = Column(String(255), nullable=False, index=True)
    phone = Column(String(50), nullable=False)
    city = Column(String(120), nullable=False)
    country_code = Column(String(2), nullable=False)
    plan = Column(String(20), default="seat", nullable=False)  # seat / agency
    rera_id = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    status = Column(String(20), default=AgentApplicationStatus.NEW.value, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)


class AgentProfile(Base):
    __tablename__ = "agent_profiles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    display_name = Column(String(255), nullable=False)
    bio = Column(Text, nullable=True)
    license_number = Column(String(100), nullable=True)
    license_verified = Column(Boolean, default=False, nullable=False)
    license_country = Column(String(2), nullable=True)
    license_state = Column(String(100), nullable=True)
    specializations = Column(JSON, default=list, nullable=False)  # residential, commercial, luxury, land
    service_areas = Column(JSON, default=list, nullable=False)    # cities/localities/pincodes
    languages = Column(JSON, default=list, nullable=False)        # English, Hindi, Spanish, etc.
    experience_years = Column(Integer, default=0, nullable=False)
    deals_closed = Column(Integer, default=0, nullable=False)
    avg_closing_days = Column(Float, nullable=True)
    repeat_client_pct = Column(Float, nullable=True)
    rating = Column(Float, default=0.0, nullable=False)
    review_count = Column(Integer, default=0, nullable=False)
    response_time_minutes = Column(Integer, nullable=True)
    tier = Column(SQLEnum(AgentTier), default=AgentTier.FREE, nullable=False)
    subscription_expires_at = Column(DateTime(timezone=True), nullable=True)
    profile_photo_url = Column(String(500), nullable=True)
    cover_photo_url = Column(String(500), nullable=True)
    social_links = Column(JSON, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    verified_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    user = relationship("User", foreign_keys=[user_id])
    mandates = relationship("Mandate", back_populates="agent", cascade="all, delete-orphan")
    reviews = relationship("AgentReview", back_populates="agent", cascade="all, delete-orphan")
    subscriptions = relationship("AgentSubscription", back_populates="agent", cascade="all, delete-orphan")


class AgentReview(Base):
    __tablename__ = "agent_reviews"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    agent_id = Column(String(36), ForeignKey("agent_profiles.id", ondelete="CASCADE"), nullable=False)
    reviewer_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="SET NULL"), nullable=True)
    role_of_reviewer = Column(String(20), default="buyer", nullable=False)  # buyer / seller
    rating = Column(Float, nullable=False)
    communication_rating = Column(Float, nullable=True)
    knowledge_rating = Column(Float, nullable=True)
    negotiation_rating = Column(Float, nullable=True)
    responsiveness_rating = Column(Float, nullable=True)
    review_text = Column(Text, nullable=True)
    is_verified_deal = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    agent = relationship("AgentProfile", back_populates="reviews")
    reviewer = relationship("User", foreign_keys=[reviewer_id])
    deal_room = relationship("DealRoom", foreign_keys=[deal_room_id])


class Mandate(Base):
    __tablename__ = "mandates"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    agent_id = Column(String(36), ForeignKey("agent_profiles.id", ondelete="CASCADE"), nullable=False)
    property_id = Column(String(36), ForeignKey("properties.id", ondelete="CASCADE"), nullable=False)
    seller_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    mandate_type = Column(String(50), default="exclusive", nullable=False)  # exclusive / non_exclusive / open
    status = Column(SQLEnum(MandateStatus), default=MandateStatus.ACTIVE, nullable=False)
    commission_pct = Column(Float, nullable=True)
    commission_fixed = Column(Float, nullable=True)
    commission_currency = Column(String(10), default="USD", nullable=True)
    valid_from = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    valid_until = Column(DateTime(timezone=True), nullable=False)
    co_broke_allowed = Column(Boolean, default=True, nullable=False)
    co_broke_split_pct = Column(Float, default=50.0, nullable=False)
    terms = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    agent = relationship("AgentProfile", back_populates="mandates")
    property = relationship("Property", foreign_keys=[property_id])
    seller = relationship("User", foreign_keys=[seller_id])


class CoBrokeAgreement(Base):
    __tablename__ = "co_broke_agreements"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    listing_id = Column(String(36), ForeignKey("listings.id", ondelete="CASCADE"), nullable=False)
    listing_agent_id = Column(String(36), ForeignKey("agent_profiles.id", ondelete="CASCADE"), nullable=False)
    co_broker_id = Column(String(36), ForeignKey("agent_profiles.id", ondelete="CASCADE"), nullable=False)
    lead_id = Column(String(36), ForeignKey("leads.id", ondelete="SET NULL"), nullable=True)
    split_listing_agent_pct = Column(Float, default=50.0, nullable=False)
    split_co_broker_pct = Column(Float, default=50.0, nullable=False)
    status = Column(String(30), default="proposed", nullable=False)  # proposed/accepted/active/completed/disputed/cancelled
    agreed_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    deal_value = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    listing = relationship("Listing", foreign_keys=[listing_id])
    listing_agent = relationship("AgentProfile", foreign_keys=[listing_agent_id])
    co_broker = relationship("AgentProfile", foreign_keys=[co_broker_id])
    lead = relationship("Lead", foreign_keys=[lead_id])


class AIConversation(Base):
    __tablename__ = "ai_conversations"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="SET NULL"), nullable=True)
    mode = Column(SQLEnum(ConversationMode), default=ConversationMode.GENERAL, nullable=False)
    language = Column(String(10), default="en", nullable=False)
    context = Column(JSON, default=dict, nullable=False)
    property_ids_discussed = Column(JSON, default=list, nullable=False)
    listing_ids_discussed = Column(JSON, default=list, nullable=False)
    lead_id = Column(String(36), ForeignKey("leads.id", ondelete="SET NULL"), nullable=True)
    summary = Column(Text, nullable=True)
    satisfaction_rating = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    user = relationship("User", foreign_keys=[user_id])
    workspace = relationship("Workspace", foreign_keys=[workspace_id])
    lead = relationship("Lead", foreign_keys=[lead_id])
    messages = relationship("AIConversationMessage", back_populates="conversation", cascade="all, delete-orphan", order_by="AIConversationMessage.created_at")


class AIConversationMessage(Base):
    __tablename__ = "ai_conversation_messages"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    conversation_id = Column(String(36), ForeignKey("ai_conversations.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(20), nullable=False)  # user / assistant / system / tool
    content = Column(Text, nullable=False)
    tool_name = Column(String(100), nullable=True)
    tool_input = Column(JSON, nullable=True)
    tool_output = Column(JSON, nullable=True)
    tokens_used = Column(Integer, nullable=True)
    latency_ms = Column(Integer, nullable=True)
    model_used = Column(String(100), nullable=True)
    # Provenance, same contract as messages.ai_generated (revision 012): the
    # assistant text in this table is produced by a keyword-matched template, so
    # it is stored False. NULL means "stored before provenance was tracked" and the
    # UI must label it unknown, never as an AI answer.
    ai_generated = Column(Boolean, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    conversation = relationship("AIConversation", back_populates="messages")


class AgentSubscription(Base):
    __tablename__ = "agent_subscriptions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    agent_id = Column(String(36), ForeignKey("agent_profiles.id", ondelete="CASCADE"), nullable=False)
    tier = Column(SQLEnum(AgentTier), default=AgentTier.FREE, nullable=False)
    price_amount = Column(Float, default=0.0, nullable=False)
    price_currency = Column(String(10), default="USD", nullable=False)
    billing_cycle = Column(String(20), default="monthly", nullable=False)  # monthly/quarterly/annual
    started_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    auto_renew = Column(Boolean, default=True, nullable=False)
    payment_reference = Column(String(255), nullable=True)
    status = Column(String(20), default="active", nullable=False)  # active/cancelled/expired/paused
    features_json = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    agent = relationship("AgentProfile", back_populates="subscriptions")


class AgentAction(Base):
    """A concrete action the AI agent proposed on a user's behalf.

    The agent records its intent here in PENDING state and nothing else happens
    until a human approves it — the approval gate that keeps the assistant from
    autonomously creating leads, offers, or messages. ``payload`` holds the
    parameters the executor needs; ``result`` records what the executed action
    produced (e.g. the created lead id). Ownership is per-user."""
    __tablename__ = "agent_actions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    conversation_id = Column(String(36), ForeignKey("ai_conversations.id", ondelete="SET NULL"), nullable=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="SET NULL"), nullable=True)
    action_type = Column(String(50), nullable=False)
    payload = Column(JSON, default=dict, nullable=False)
    status = Column(SQLEnum(AgentActionStatus), default=AgentActionStatus.PENDING, nullable=False)
    result = Column(JSON, nullable=True)
    error = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    decided_at = Column(DateTime(timezone=True), nullable=True)

    conversation = relationship("AIConversation", foreign_keys=[conversation_id])
    user = relationship("User", foreign_keys=[user_id])
