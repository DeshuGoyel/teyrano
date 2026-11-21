"""CRM domain models for the Teyrano real estate platform.

Covers contacts, leads, pipelines, activities, site visits,
campaigns, and communication logs.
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
from app.models.property import PropertyType


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class LeadStatus(str, enum.Enum):
    NEW = "new"
    CONTACTED = "contacted"
    QUALIFIED = "qualified"
    SITE_VISIT_SCHEDULED = "site_visit_scheduled"
    SITE_VISIT_DONE = "site_visit_done"
    NEGOTIATING = "negotiating"
    OFFER_MADE = "offer_made"
    WON = "won"
    LOST = "lost"
    NURTURING = "nurturing"


class LeadSource(str, enum.Enum):
    PLATFORM = "platform"
    WHATSAPP = "whatsapp"
    WEBSITE = "website"
    REFERRAL = "referral"
    SOCIAL_MEDIA = "social_media"
    WALK_IN = "walk_in"
    CAMPAIGN = "campaign"
    CO_BROKE = "co_broke"
    AI_MATCHED = "ai_matched"
    OTHER = "other"


class ActivityType(str, enum.Enum):
    CALL = "call"
    EMAIL = "email"
    WHATSAPP = "whatsapp"
    SMS = "sms"
    SITE_VISIT = "site_visit"
    MEETING = "meeting"
    NOTE = "note"
    DOCUMENT = "document"
    OFFER = "offer"
    FOLLOW_UP = "follow_up"
    AI_ACTION = "ai_action"


class CampaignType(str, enum.Enum):
    EMAIL = "email"
    SMS = "sms"
    WHATSAPP = "whatsapp"
    SOCIAL = "social"
    PUSH_NOTIFICATION = "push_notification"
    MULTI_CHANNEL = "multi_channel"


class PipelineType(str, enum.Enum):
    BUYING = "buying"
    SELLING = "selling"
    RENTING = "renting"
    INVESTMENT = "investment"
    CUSTOM = "custom"


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class Contact(Base):
    __tablename__ = "contacts"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False)
    owner_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    first_name = Column(String(255), nullable=False)
    last_name = Column(String(255), nullable=True)
    email = Column(String(255), nullable=True)
    phone = Column(String(30), nullable=True)
    phone_country_code = Column(String(10), nullable=True)
    whatsapp = Column(String(30), nullable=True)
    company = Column(String(255), nullable=True)
    designation = Column(String(255), nullable=True)
    contact_type = Column(String(20), nullable=False)  # buyer/seller/agent/builder/investor/lawyer/banker/other
    preferred_language = Column(String(10), default="en", nullable=False)
    preferred_contact_method = Column(String(20), default="whatsapp", nullable=False)
    country_code = Column(String(2), nullable=True)
    city = Column(String(255), nullable=True)
    address = Column(Text, nullable=True)
    tags = Column(JSON, nullable=True)  # list of tag strings
    custom_fields = Column(JSON, nullable=True)
    source = Column(SQLEnum(LeadSource), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    last_contacted_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    workspace = relationship("Workspace", foreign_keys=[workspace_id])
    owner = relationship("User", foreign_keys=[owner_id])
    leads = relationship("Lead", back_populates="contact", cascade="all, delete-orphan")
    communication_logs = relationship("CommunicationLog", back_populates="contact", cascade="all, delete-orphan")


class Pipeline(Base):
    __tablename__ = "pipelines"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    pipeline_type = Column(SQLEnum(PipelineType), nullable=False)
    is_default = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    workspace = relationship("Workspace", foreign_keys=[workspace_id])
    stages = relationship("PipelineStage", back_populates="pipeline", cascade="all, delete-orphan", order_by="PipelineStage.sort_order")
    leads = relationship("Lead", back_populates="pipeline")


class PipelineStage(Base):
    __tablename__ = "pipeline_stages"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    pipeline_id = Column(String(36), ForeignKey("pipelines.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    sort_order = Column(Integer, default=0, nullable=False)
    color = Column(String(20), nullable=True)
    auto_actions = Column(JSON, nullable=True)
    is_won_stage = Column(Boolean, default=False, nullable=False)
    is_lost_stage = Column(Boolean, default=False, nullable=False)

    pipeline = relationship("Pipeline", back_populates="stages")
    leads = relationship("Lead", back_populates="stage")


class Lead(Base):
    __tablename__ = "leads"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False)
    contact_id = Column(String(36), ForeignKey("contacts.id", ondelete="CASCADE"), nullable=False)
    listing_id = Column(String(36), ForeignKey("listings.id", ondelete="SET NULL"), nullable=True)
    property_id = Column(String(36), ForeignKey("properties.id", ondelete="SET NULL"), nullable=True)
    pipeline_id = Column(String(36), ForeignKey("pipelines.id", ondelete="CASCADE"), nullable=False)
    stage_id = Column(String(36), ForeignKey("pipeline_stages.id", ondelete="SET NULL"), nullable=True)
    assigned_to = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    source = Column(SQLEnum(LeadSource), nullable=True)
    status = Column(SQLEnum(LeadStatus), default=LeadStatus.NEW, nullable=False)
    budget_min = Column(Float, nullable=True)
    budget_max = Column(Float, nullable=True)
    budget_currency = Column(String(10), default="USD", nullable=False)
    preferred_property_type = Column(SQLEnum(PropertyType, native_enum=False, values_callable=lambda e: [m.value for m in e]), nullable=True)
    preferred_bedrooms = Column(Integer, nullable=True)
    preferred_locations = Column(JSON, nullable=True)  # list of location strings
    requirements_text = Column(Text, nullable=True)
    ai_score = Column(Float, default=0, nullable=False)
    ai_insights = Column(JSON, nullable=True)
    expected_close_date = Column(DateTime(timezone=True), nullable=True)
    actual_close_date = Column(DateTime(timezone=True), nullable=True)
    deal_value = Column(Float, nullable=True)
    deal_currency = Column(String(10), nullable=True)
    lost_reason = Column(Text, nullable=True)
    is_hot = Column(Boolean, default=False, nullable=False)
    follow_up_date = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    # Relationships
    workspace = relationship("Workspace", foreign_keys=[workspace_id])
    contact = relationship("Contact", back_populates="leads")
    listing = relationship("Listing", back_populates="leads")
    property = relationship("Property", foreign_keys=[property_id])
    pipeline = relationship("Pipeline", back_populates="leads")
    stage = relationship("PipelineStage", back_populates="leads")
    assigned_user = relationship("User", foreign_keys=[assigned_to])
    activities = relationship("LeadActivity", back_populates="lead", cascade="all, delete-orphan", order_by="LeadActivity.created_at.desc()")
    site_visits = relationship("SiteVisit", back_populates="lead", cascade="all, delete-orphan")


class LeadActivity(Base):
    __tablename__ = "lead_activities"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    lead_id = Column(String(36), ForeignKey("leads.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    activity_type = Column(SQLEnum(ActivityType), nullable=False)
    subject = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    metadata_json = Column(JSON, nullable=True)
    scheduled_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    duration_minutes = Column(Integer, nullable=True)
    outcome = Column(String(255), nullable=True)
    next_action = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    lead = relationship("Lead", back_populates="activities")
    user = relationship("User", foreign_keys=[user_id])


class SiteVisit(Base):
    __tablename__ = "site_visits"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    lead_id = Column(String(36), ForeignKey("leads.id", ondelete="CASCADE"), nullable=False)
    listing_id = Column(String(36), ForeignKey("listings.id", ondelete="SET NULL"), nullable=True)
    visitor_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    agent_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    scheduled_at = Column(DateTime(timezone=True), nullable=False)
    actual_visit_at = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(20), default="scheduled", nullable=False)  # scheduled/completed/cancelled/no_show
    visitor_feedback = Column(Text, nullable=True)
    agent_notes = Column(Text, nullable=True)
    inspection_checklist = Column(JSON, nullable=True)
    rating = Column(Integer, nullable=True)
    follow_up_action = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    lead = relationship("Lead", back_populates="site_visits")
    listing = relationship("Listing", back_populates="visits")
    visitor = relationship("User", foreign_keys=[visitor_id])
    agent = relationship("User", foreign_keys=[agent_id])


class Campaign(Base):
    __tablename__ = "campaigns"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    campaign_type = Column(SQLEnum(CampaignType), nullable=False)
    subject = Column(String(500), nullable=True)
    content = Column(Text, nullable=True)
    template_id = Column(String(255), nullable=True)
    target_segment = Column(JSON, nullable=True)
    send_at = Column(DateTime(timezone=True), nullable=True)
    status = Column(String(20), default="draft", nullable=False)  # draft/scheduled/sending/sent/completed
    total_recipients = Column(Integer, default=0, nullable=False)
    delivered = Column(Integer, default=0, nullable=False)
    opened = Column(Integer, default=0, nullable=False)
    clicked = Column(Integer, default=0, nullable=False)
    converted = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    workspace = relationship("Workspace", foreign_keys=[workspace_id])


class CommunicationLog(Base):
    __tablename__ = "communication_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False)
    contact_id = Column(String(36), ForeignKey("contacts.id", ondelete="CASCADE"), nullable=False)
    lead_id = Column(String(36), ForeignKey("leads.id", ondelete="SET NULL"), nullable=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    channel = Column(String(20), nullable=False)  # email/whatsapp/sms/call/in_app
    direction = Column(String(10), nullable=False)  # inbound/outbound
    subject = Column(String(500), nullable=True)
    content = Column(Text, nullable=False)
    status = Column(String(20), default="sent", nullable=False)  # sent/delivered/read/failed
    metadata_json = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    workspace = relationship("Workspace", foreign_keys=[workspace_id])
    contact = relationship("Contact", back_populates="communication_logs")
    lead = relationship("Lead", foreign_keys=[lead_id])
    user = relationship("User", foreign_keys=[user_id])
