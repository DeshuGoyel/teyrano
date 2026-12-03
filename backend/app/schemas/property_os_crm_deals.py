"""Pydantic v2 schemas for the Property OS real estate platform.

Covers properties, listings, CRM (contacts, leads, pipelines), deals,
agent profiles, AI conversations, valuations, and analytics dashboards.
"""

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_validator

from app.schemas.schemas import ORMModel, UserResponse
from app.models.property import (
    PropertyType,
    ListingType,
    ListingStatus,
    VerificationLevel,
    MediaType,
)
# Single source of truth for CRM enums: reuse the exact classes the DB columns
# use, so request validation can never accept a value the column would reject.
from app.models.crm import (
    LeadStatus,
    LeadSource,
    ActivityType,
    CampaignType,
    PipelineType,
)


# ---------------------------------------------------------------------------
# Deal enums — single source of truth: the exact classes the DB columns use,
# so the API can never accept a stage/status the model would reject.
# ---------------------------------------------------------------------------
from app.models.deal import DealStage, OfferStatus, MilestoneStatus


# ---------------------------------------------------------------------------
# Agent enums — single source of truth: the exact classes the DB columns use
# (app.models.agent_profile). The schema previously redefined these with
# divergent members (STARTER/PROFESSIONAL vs FREE/PRO; PROPERTY_SEARCH/LEGAL vs
# SEARCH/DOCUMENT_REVIEW), which made response validation reject real stored
# values and let writes pass enum members the column could not persist.
# ---------------------------------------------------------------------------
from app.models.agent_profile import AgentTier, MandateStatus, ConversationMode, AgentActionStatus
from app.schemas.property_os_properties import (  # noqa: F401
    ListingResponse,
    ListingSearchItem,
    PropertyPublicItem,
)



# ---- Contact --------------------------------------------------------------


class ContactCreate(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=255)
    last_name: Optional[str] = Field(None, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=30)
    phone_country_code: Optional[str] = Field(None, max_length=10)
    whatsapp: Optional[str] = Field(None, max_length=30)
    company: Optional[str] = Field(None, max_length=255)
    designation: Optional[str] = Field(None, max_length=255)
    contact_type: str = Field(..., min_length=1, max_length=20)  # buyer/seller/agent/...
    preferred_language: Optional[str] = Field("en", max_length=10)
    preferred_contact_method: Optional[str] = Field("whatsapp", max_length=20)
    country_code: Optional[str] = Field(None, max_length=2)
    city: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = None
    tags: Optional[List[str]] = Field(default_factory=list)
    source: Optional[LeadSource] = None


class ContactUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=255)
    last_name: Optional[str] = Field(None, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=30)
    phone_country_code: Optional[str] = Field(None, max_length=10)
    whatsapp: Optional[str] = Field(None, max_length=30)
    company: Optional[str] = Field(None, max_length=255)
    designation: Optional[str] = Field(None, max_length=255)
    contact_type: Optional[str] = Field(None, min_length=1, max_length=20)
    preferred_language: Optional[str] = Field(None, max_length=10)
    preferred_contact_method: Optional[str] = Field(None, max_length=20)
    country_code: Optional[str] = Field(None, max_length=2)
    city: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = None
    tags: Optional[List[str]] = None
    source: Optional[LeadSource] = None
    is_active: Optional[bool] = None


class ContactResponse(ORMModel):
    id: str
    workspace_id: str
    owner_id: str
    first_name: str
    last_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    phone_country_code: Optional[str] = None
    whatsapp: Optional[str] = None
    company: Optional[str] = None
    designation: Optional[str] = None
    contact_type: str
    preferred_language: Optional[str] = None
    preferred_contact_method: Optional[str] = None
    country_code: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    tags: Optional[List[str]] = None
    source: Optional[LeadSource] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


# ---- Pipeline & Stage -----------------------------------------------------


class PipelineStageCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    sort_order: int = Field(0, ge=0)
    color: Optional[str] = Field(None, max_length=20)
    auto_actions: Optional[Dict[str, Any]] = None
    is_won_stage: bool = False
    is_lost_stage: bool = False


class PipelineStageResponse(ORMModel):
    id: str
    pipeline_id: str
    name: str
    sort_order: int
    color: Optional[str] = None
    auto_actions: Optional[Dict[str, Any]] = None
    is_won_stage: bool
    is_lost_stage: bool


class PipelineCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    pipeline_type: PipelineType = PipelineType.BUYING
    is_default: bool = False
    stages: List[PipelineStageCreate] = Field(default_factory=list)


class PipelineResponse(ORMModel):
    id: str
    workspace_id: str
    name: str
    pipeline_type: PipelineType
    is_default: bool
    created_at: datetime
    stages: List[PipelineStageResponse] = Field(default_factory=list)


# ---- Lead Activity --------------------------------------------------------


class LeadActivityCreate(BaseModel):
    activity_type: ActivityType
    subject: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(None, ge=0)
    outcome: Optional[str] = Field(None, max_length=255)
    next_action: Optional[str] = Field(None, max_length=255)
    metadata_info: Optional[Dict[str, Any]] = None


class LeadActivityResponse(ORMModel):
    id: str
    lead_id: str
    user_id: Optional[str] = None
    activity_type: ActivityType
    subject: str
    description: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    outcome: Optional[str] = None
    next_action: Optional[str] = None
    created_at: datetime


# ---- Lead -----------------------------------------------------------------


class LeadCreate(BaseModel):
    contact_id: str = Field(..., min_length=36, max_length=36)
    listing_id: Optional[str] = Field(None, min_length=36, max_length=36)
    property_id: Optional[str] = Field(None, min_length=36, max_length=36)
    pipeline_id: str = Field(..., min_length=36, max_length=36)
    source: LeadSource
    budget_min: Optional[float] = Field(None, ge=0)
    budget_max: Optional[float] = Field(None, ge=0)
    budget_currency: str = Field("USD", max_length=10)
    preferred_property_type: Optional[PropertyType] = None
    preferred_bedrooms: Optional[int] = Field(None, ge=0)
    preferred_locations: Optional[List[str]] = Field(default_factory=list)
    requirements_text: Optional[str] = None


class LeadUpdate(BaseModel):
    stage_id: Optional[str] = Field(None, min_length=36, max_length=36)
    assigned_to: Optional[str] = Field(None, min_length=36, max_length=36)
    status: Optional[LeadStatus] = None
    follow_up_date: Optional[datetime] = None
    lost_reason: Optional[str] = None
    budget_min: Optional[float] = Field(None, ge=0)
    budget_max: Optional[float] = Field(None, ge=0)
    budget_currency: Optional[str] = Field(None, max_length=10)
    preferred_property_type: Optional[PropertyType] = None
    preferred_bedrooms: Optional[int] = Field(None, ge=0)
    preferred_locations: Optional[List[str]] = None
    requirements_text: Optional[str] = None
    listing_id: Optional[str] = Field(None, min_length=36, max_length=36)
    property_id: Optional[str] = Field(None, min_length=36, max_length=36)
    source: Optional[LeadSource] = None
    # Closure facts. Without these the dashboard's revenue_month / avg_closing_days
    # could never be non-zero (no way to record them), and marking a lead WON left
    # no date to attribute the closure to a period.
    actual_close_date: Optional[datetime] = None
    deal_value: Optional[float] = Field(None, ge=0)
    deal_currency: Optional[str] = Field(None, max_length=10)


class LeadResponse(ORMModel):
    id: str
    workspace_id: str
    contact_id: str
    listing_id: Optional[str] = None
    property_id: Optional[str] = None
    pipeline_id: str
    stage_id: Optional[str] = None
    assigned_to: Optional[str] = None
    source: Optional[LeadSource] = None
    status: LeadStatus
    budget_min: Optional[float] = None
    budget_max: Optional[float] = None
    budget_currency: str
    preferred_property_type: Optional[PropertyType] = None
    preferred_bedrooms: Optional[int] = None
    preferred_locations: Optional[List[str]] = None
    requirements_text: Optional[str] = None
    follow_up_date: Optional[datetime] = None
    lost_reason: Optional[str] = None
    ai_score: float
    is_hot: bool
    actual_close_date: Optional[datetime] = None
    deal_value: Optional[float] = None
    deal_currency: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class LeadDetailResponse(LeadResponse):
    contact: Optional[ContactResponse] = None
    activities: List[LeadActivityResponse] = Field(default_factory=list)
    listing: Optional[ListingResponse] = None


class LeadKanbanStage(BaseModel):
    stage_id: str
    stage_name: str
    sort_order: int
    leads: List[LeadResponse] = Field(default_factory=list)
    count: int = 0


class LeadKanbanResponse(BaseModel):
    pipeline_id: str
    pipeline_name: str
    stages: List[LeadKanbanStage] = Field(default_factory=list)


# ---- Site Visit -----------------------------------------------------------


class SiteVisitCreate(BaseModel):
    lead_id: str = Field(..., min_length=36, max_length=36)
    listing_id: Optional[str] = Field(None, min_length=36, max_length=36)
    scheduled_at: datetime
    agent_notes: Optional[str] = None


class SiteVisitUpdate(BaseModel):
    scheduled_at: Optional[datetime] = None
    actual_visit_at: Optional[datetime] = None
    status: Optional[str] = Field(None, max_length=20)
    visitor_feedback: Optional[str] = None
    agent_notes: Optional[str] = None
    rating: Optional[int] = Field(None, ge=1, le=5)
    follow_up_action: Optional[str] = Field(None, max_length=255)


class SiteVisitResponse(ORMModel):
    id: str
    lead_id: str
    listing_id: Optional[str] = None
    visitor_id: str
    agent_id: Optional[str] = None
    scheduled_at: datetime
    actual_visit_at: Optional[datetime] = None
    status: str
    visitor_feedback: Optional[str] = None
    agent_notes: Optional[str] = None
    inspection_checklist: Optional[Dict[str, Any]] = None
    rating: Optional[int] = None
    follow_up_action: Optional[str] = None
    created_at: datetime


# ---- Campaign -------------------------------------------------------------


class CampaignCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    campaign_type: CampaignType
    subject: Optional[str] = Field(None, max_length=500)
    content: Optional[str] = None
    template_id: Optional[str] = Field(None, max_length=255)
    target_segment: Optional[Dict[str, Any]] = None
    send_at: Optional[datetime] = None


class CampaignUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    campaign_type: Optional[CampaignType] = None
    subject: Optional[str] = Field(None, max_length=500)
    content: Optional[str] = None
    template_id: Optional[str] = Field(None, max_length=255)
    target_segment: Optional[Dict[str, Any]] = None
    send_at: Optional[datetime] = None
    status: Optional[str] = Field(None, max_length=20)


class CampaignResponse(ORMModel):
    id: str
    workspace_id: str
    name: str
    campaign_type: CampaignType
    subject: Optional[str] = None
    content: Optional[str] = None
    template_id: Optional[str] = None
    target_segment: Optional[Dict[str, Any]] = None
    send_at: Optional[datetime] = None
    status: str
    total_recipients: int
    delivered: int
    opened: int
    clicked: int
    converted: int
    created_at: datetime


# ---- Communication Log ----------------------------------------------------


class CommunicationLogCreate(BaseModel):
    contact_id: str = Field(..., min_length=36, max_length=36)
    lead_id: Optional[str] = Field(None, min_length=36, max_length=36)
    channel: str = Field(..., max_length=20)  # email/whatsapp/sms/call/in_app
    direction: str = Field(..., pattern="^(inbound|outbound)$")
    subject: Optional[str] = Field(None, max_length=500)
    content: str = Field(..., min_length=1)
    status: Optional[str] = Field(None, max_length=20)
    metadata_info: Optional[Dict[str, Any]] = None


class CommunicationLogResponse(ORMModel):
    id: str
    workspace_id: str
    contact_id: str
    lead_id: Optional[str] = None
    user_id: Optional[str] = None
    channel: str
    direction: str
    subject: Optional[str] = None
    content: str
    status: str
    created_at: datetime


# ═══════════════════════════════════════════════════════════════════════════
# DEAL SCHEMAS
# ═══════════════════════════════════════════════════════════════════════════


# ---- Offer ----------------------------------------------------------------


class OfferCreate(BaseModel):
    listing_id: str = Field(..., min_length=36, max_length=36)
    offer_amount: float = Field(..., gt=0)
    currency: str = Field("USD", max_length=10)
    conditions: Optional[List[str]] = None  # list of subject-to clauses
    financing_type: Optional[str] = Field(None, max_length=20)  # cash/mortgage/mixed
    mortgage_pre_approval: bool = False
    earnest_money_amount: Optional[float] = Field(None, ge=0)
    validity_hours: int = Field(72, ge=1, le=720)


class CounterOfferCreate(BaseModel):
    offer_amount: float = Field(..., gt=0)
    conditions: Optional[List[str]] = None
    response_note: Optional[str] = None
    validity_hours: Optional[int] = Field(None, ge=1, le=720)


class OfferResponse(ORMModel):
    id: str
    listing_id: str
    buyer_id: str
    agent_id: Optional[str] = None
    offer_amount: float
    currency: str
    conditions: Optional[List[str]] = None
    financing_type: Optional[str] = None
    mortgage_pre_approval: bool
    earnest_money_amount: Optional[float] = None
    validity_hours: int
    status: OfferStatus
    counter_offer_id: Optional[str] = None
    response_note: Optional[str] = None
    submitted_at: datetime
    responded_at: Optional[datetime] = None


class ListingBidBoardResponse(BaseModel):
    """Seller-side ranked bid board for one listing: every offer on it,
    highest bid first ("jitni bid, utna rank"), earliest submission breaking
    ties. Sealed — buyers never see competitors' bids, only the seller side."""
    listing_id: str
    seller_id: str
    total_bids: int
    highest_bid: Optional[float] = None
    best_offer_id: Optional[str] = None
    offers: List[OfferResponse] = Field(default_factory=list)


# ---- Deal Participant -----------------------------------------------------


class DealParticipantAdd(BaseModel):
    user_id: str = Field(..., min_length=36, max_length=36)
    role: str = Field(..., min_length=1, max_length=30)  # buyer, seller, agent, lawyer, etc.
    permissions: Optional[Dict[str, Any]] = None


class DealParticipantResponse(ORMModel):
    id: str
    deal_room_id: str
    user_id: str
    role: str
    permissions: Optional[Dict[str, Any]] = None
    is_active: bool
    joined_at: datetime
    user: Optional[UserResponse] = None


# ---- Deal Milestone -------------------------------------------------------


class DealMilestoneCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = None
    stage: DealStage
    due_date: Optional[datetime] = None
    sort_order: int = Field(0, ge=0)
    assigned_to: Optional[str] = Field(None, min_length=36, max_length=36)


class DealMilestoneUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=500)
    description: Optional[str] = None
    status: Optional[MilestoneStatus] = None
    due_date: Optional[datetime] = None
    sort_order: Optional[int] = Field(None, ge=0)
    assigned_to: Optional[str] = Field(None, min_length=36, max_length=36)
    notes: Optional[str] = None


class DealMilestoneResponse(ORMModel):
    id: str
    deal_room_id: str
    title: str
    description: Optional[str] = None
    stage: DealStage
    status: MilestoneStatus
    assigned_to: Optional[str] = None
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    sort_order: int
    notes: Optional[str] = None
    created_at: datetime


# ---- Deal Document --------------------------------------------------------


class DealDocumentCreate(BaseModel):
    document_type: str = Field(..., min_length=1, max_length=50)
    file_url: str = Field(..., min_length=1)
    file_name: str = Field(..., min_length=1, max_length=500)
    file_size: Optional[int] = None
    requires_signature: bool = False
    milestone_id: Optional[str] = Field(None, min_length=36, max_length=36)


class DealDocumentResponse(ORMModel):
    id: str
    deal_room_id: str
    milestone_id: Optional[str] = None
    uploaded_by: Optional[str] = None
    document_type: str
    file_url: str
    file_name: str
    file_size: Optional[int] = None
    requires_signature: bool
    signed_by: Optional[List[str]] = None
    signed_at: Optional[datetime] = None
    status: str
    reviewer_notes: Optional[str] = None
    is_confidential: bool
    created_at: datetime


# ---- Deal Message ---------------------------------------------------------


class DealMessageCreate(BaseModel):
    content: str = Field(..., min_length=1)
    message_type: Optional[str] = Field("text", max_length=30)  # text/system/document/milestone_update


class DealMessageResponse(ORMModel):
    id: str
    deal_room_id: str
    sender_id: Optional[str] = None
    content: str
    message_type: str
    is_ai_generated: bool
    created_at: datetime
    sender: Optional[UserResponse] = None


# ---- Deal Room ------------------------------------------------------------


class DealRoomCreate(BaseModel):
    listing_id: str = Field(..., min_length=36, max_length=36)
    offer_id: str = Field(..., min_length=36, max_length=36)


class DealRoomResponse(ORMModel):
    id: str
    listing_id: str
    offer_id: Optional[str] = None
    buyer_id: str
    seller_id: str
    current_stage: DealStage
    agreed_price: float
    currency: str
    earnest_money_amount: Optional[float] = None
    earnest_money_status: Optional[str] = None
    escrow_partner: Optional[str] = None
    escrow_reference: Optional[str] = None
    registration_date: Optional[datetime] = None
    possession_date: Optional[datetime] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class DealRoomDetailResponse(DealRoomResponse):
    participants: List[DealParticipantResponse] = Field(default_factory=list)
    milestones: List[DealMilestoneResponse] = Field(default_factory=list)
    documents: List[DealDocumentResponse] = Field(default_factory=list)
    messages: List[DealMessageResponse] = Field(default_factory=list)



from app.schemas.property_os_agents_ai import *  # noqa: F401, F403
