"""Pydantic v2 schemas for Agent Profiles, AI Conversations, Valuations, and Analytics."""

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_validator

from app.models.agent_profile import AgentTier, MandateStatus, ConversationMode, AgentActionStatus
from app.models.property import PropertyType
from app.schemas.schemas import ORMModel, UserResponse
from app.schemas.property_os_properties import (  # noqa: F401
    ListingSearchItem,
    PropertyPublicItem,
)

# ═══════════════════════════════════════════════════════════════════════════
# AGENT SCHEMAS
# ═══════════════════════════════════════════════════════════════════════════


# ---- Agent Profile --------------------------------------------------------


class AgentProfileCreate(BaseModel):
    display_name: str = Field(..., min_length=1, max_length=255)
    bio: Optional[str] = None
    license_number: Optional[str] = Field(None, max_length=100)
    license_country: Optional[str] = Field(None, min_length=2, max_length=2)
    license_state: Optional[str] = Field(None, max_length=255)
    specializations: Optional[List[str]] = Field(default_factory=list)
    service_areas: Optional[List[str]] = Field(default_factory=list)
    languages: Optional[List[str]] = Field(default_factory=list)
    experience_years: Optional[int] = Field(None, ge=0)
    profile_photo_url: Optional[str] = None


class AgentProfileUpdate(BaseModel):
    display_name: Optional[str] = Field(None, min_length=1, max_length=255)
    bio: Optional[str] = None
    license_number: Optional[str] = Field(None, max_length=100)
    license_country: Optional[str] = Field(None, min_length=2, max_length=2)
    license_state: Optional[str] = Field(None, max_length=255)
    specializations: Optional[List[str]] = None
    service_areas: Optional[List[str]] = None
    languages: Optional[List[str]] = None
    experience_years: Optional[int] = Field(None, ge=0)
    profile_photo_url: Optional[str] = None


class AgentProfileResponse(ORMModel):
    id: str
    user_id: str
    display_name: str
    bio: Optional[str] = None
    license_number: Optional[str] = None
    license_country: Optional[str] = None
    license_state: Optional[str] = None
    license_verified: bool
    specializations: Optional[List[str]] = None
    service_areas: Optional[List[str]] = None
    languages: Optional[List[str]] = None
    experience_years: Optional[int] = None
    profile_photo_url: Optional[str] = None
    tier: AgentTier
    rating: float
    review_count: int
    deals_closed: int
    response_time_minutes: Optional[float] = None
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AgentLicenseVerificationReview(BaseModel):
    """Human platform-admin decision; evidence is recorded, not independently checked."""

    model_config = ConfigDict(extra="forbid")

    decision: Literal["approve", "revoke"]
    evidence_reference: str = Field(..., min_length=1, max_length=500)
    reason: str = Field(..., min_length=1, max_length=1000)

    @field_validator("evidence_reference", "reason")
    @classmethod
    def require_nonblank_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("must contain non-whitespace text")
        return value


class AgentLicenseReviewQueueItem(BaseModel):
    """Minimal private review fields; no account contact or profile extras."""

    model_config = ConfigDict(extra="forbid")

    agent_id: str
    display_name: str
    license_number: str
    license_country: str
    license_state: Optional[str] = None

class AgentSearchRequest(BaseModel):
    country: Optional[str] = Field(None, min_length=2, max_length=2)
    city: Optional[str] = None
    specialization: Optional[str] = None
    min_rating: Optional[float] = Field(None, ge=0, le=5)
    language: Optional[str] = None
    page: int = Field(1, ge=1)
    page_size: int = Field(20, ge=1, le=100)


# ---- Founding-seat application (public funnel) ----------------------------


class AgentApplicationCreate(BaseModel):
    """A public founding-seat application. Anonymous by design: no ``user_id``,
    because an applicant has not registered.

    ``website`` is a honeypot. A real browser never fills the hidden field; a bot
    does. The route treats a non-empty ``website`` as spam and stores nothing, so
    the value is validated away at the edge and never reaches the model or a
    column - it exists here only so the field parses without a 422 that would
    leak to a human which control was the trap."""

    full_name: str = Field(..., min_length=1, max_length=255)
    agency: Optional[str] = Field(None, max_length=255)
    email: EmailStr
    phone: str = Field(..., min_length=5, max_length=50)
    city: str = Field(..., min_length=1, max_length=120)
    country_code: str = Field(..., min_length=2, max_length=2)
    plan: str = Field("seat", pattern="^(seat|agency)$")
    rera_id: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = Field(None, max_length=4000)
    website: Optional[str] = Field(None, max_length=2000)

    @field_validator("country_code")
    @classmethod
    def _country_code_upper(cls, v: str) -> str:
        return v.upper()


class AgentApplicationReceived(BaseModel):
    """What the public form gets back. Says only what is now true: the row was
    written (``received``) and the promised human follow-up window. It makes no
    claim that a seat has been reserved."""

    id: str
    status: str
    next_step: str


class AgentApplicationAdminResponse(ORMModel):
    id: str
    full_name: str
    agency: Optional[str] = None
    email: str
    phone: str
    city: str
    country_code: str
    plan: str
    rera_id: Optional[str] = None
    notes: Optional[str] = None
    status: str
    created_at: datetime


# ---- Agent Review ---------------------------------------------------------


class AgentReviewCreate(BaseModel):
    """A review of an agent. The subject agent comes from the URL path, never
    the body — so a client cannot redirect its reputation attack onto someone
    else's storefront by replaying an ``agent_id``."""

    deal_room_id: Optional[str] = Field(None, min_length=36, max_length=36)
    role_of_reviewer: str = Field("buyer", pattern="^(buyer|seller|buyer_agent|seller_agent)$")
    rating: float = Field(..., ge=1.0, le=5.0)
    review_text: Optional[str] = Field(None, max_length=4000)
    communication_rating: Optional[float] = Field(None, ge=1, le=5)
    knowledge_rating: Optional[float] = Field(None, ge=1, le=5)
    negotiation_rating: Optional[float] = Field(None, ge=1, le=5)
    responsiveness_rating: Optional[float] = Field(None, ge=1, le=5)


class AgentReviewResponse(ORMModel):
    id: str
    agent_id: str
    reviewer_id: str
    deal_room_id: Optional[str] = None
    role_of_reviewer: str
    rating: float
    review_text: Optional[str] = None
    communication_rating: Optional[float] = None
    knowledge_rating: Optional[float] = None
    negotiation_rating: Optional[float] = None
    responsiveness_rating: Optional[float] = None
    is_verified_deal: bool
    created_at: datetime


# ---- Mandate --------------------------------------------------------------


class MandateCreate(BaseModel):
    """Field names mirror the ``mandates`` columns exactly (``valid_from`` /
    ``valid_until``, no ``listing_id``); a request that names something the
    table does not store used to blow up on an unexpected keyword.

    ``agent_id`` is the agent being engaged and is required: only the property's
    owner can grant a mandate, so the engagement is never self-declared by the
    brokerage that benefits from it.
    """

    property_id: str = Field(..., min_length=36, max_length=36)
    agent_id: str = Field(..., min_length=36, max_length=36)
    seller_id: Optional[str] = Field(None, min_length=36, max_length=36)
    mandate_type: str = Field("exclusive", pattern="^(exclusive|non_exclusive|open)$")
    commission_pct: Optional[float] = Field(None, gt=0, le=100)
    commission_fixed: Optional[float] = Field(None, gt=0)
    commission_currency: str = Field("USD", min_length=3, max_length=10)
    valid_from: Optional[datetime] = None
    valid_until: datetime
    co_broke_allowed: bool = True
    co_broke_split_pct: Optional[float] = Field(None, ge=0, le=100)
    terms: Optional[str] = Field(None, max_length=4000)


class MandateResponse(ORMModel):
    id: str
    agent_id: str
    seller_id: str
    property_id: str
    mandate_type: str
    status: MandateStatus
    commission_pct: Optional[float] = None
    commission_fixed: Optional[float] = None
    commission_currency: Optional[str] = None
    valid_from: datetime
    valid_until: datetime
    co_broke_allowed: bool
    co_broke_split_pct: Optional[float] = None
    terms: Optional[str] = None
    created_at: datetime


# ---- Co-Broke Agreement ---------------------------------------------------


class CoBrokeCreate(BaseModel):
    """``split_pct`` is the listing agent's share; the co-broker is always
    booked at the complement, so the two columns can never disagree with each
    other or sum to something other than 100%."""

    listing_id: str = Field(..., min_length=36, max_length=36)
    co_broker_agent_id: str = Field(..., min_length=36, max_length=36)
    split_pct: float = Field(50.0, gt=0, lt=100)
    lead_id: Optional[str] = Field(None, min_length=36, max_length=36)
    notes: Optional[str] = Field(None, max_length=4000)


class CoBrokeResponse(ORMModel):
    id: str
    listing_id: str
    listing_agent_id: str
    co_broker_id: str
    lead_id: Optional[str] = None
    split_listing_agent_pct: float
    split_co_broker_pct: float
    status: str
    agreed_at: Optional[datetime] = None
    deal_value: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime


# ---- Agent Subscription ---------------------------------------------------


class AgentSubscriptionCreate(BaseModel):
    """Tier names are the persisted ``AgentTier`` enum, so a request can never
    ask for a plan the column would reject. The free tier is not purchasable —
    it is the state you are already in."""

    tier: AgentTier
    billing_cycle: str = Field("monthly", pattern="^(monthly|quarterly|annual)$")
    auto_renew: bool = True


class AgentSubscriptionResponse(ORMModel):
    id: str
    agent_id: str
    tier: AgentTier
    billing_cycle: str
    price_amount: float
    price_currency: str
    status: str
    started_at: datetime
    expires_at: datetime
    payment_reference: Optional[str] = None
    auto_renew: bool
    created_at: datetime


# ═══════════════════════════════════════════════════════════════════════════
# AI AGENT SCHEMAS
# ═══════════════════════════════════════════════════════════════════════════


class AIConversationCreate(BaseModel):
    mode: ConversationMode = ConversationMode.GENERAL
    language: str = Field("en", max_length=10)


class AIConversationResponse(ORMModel):
    """Mirrors the AIConversation columns. The table has no title/is_active
    columns, so those fields were removed rather than silently failing
    serialization for every stored conversation."""
    id: str
    user_id: str
    workspace_id: Optional[str] = None
    mode: ConversationMode
    language: str
    summary: Optional[str] = None
    messages_count: int = 0
    created_at: datetime
    updated_at: datetime


class AIMessageCreate(BaseModel):
    content: str = Field(..., min_length=1)


class AIMessageResponse(ORMModel):
    """One stored line of an AI-advisor conversation.

    `ai_generated` is None for rows written before provenance was tracked
    (revision 015); the UI must label those as unknown rather than as an AI
    answer. The fields mirror the real columns of `ai_conversation_messages` -
    this schema previously described `token_count`/`metadata_info`, which the
    table does not have, and no route ever used it.
    """
    id: str
    conversation_id: str
    role: str
    content: str
    tool_name: Optional[str] = None
    tokens_used: Optional[int] = None
    model_used: Optional[str] = None
    ai_generated: Optional[bool] = None
    created_at: datetime


class AIAgentRequest(BaseModel):
    content: str = Field(..., min_length=1)
    mode: Optional[ConversationMode] = None
    language: Optional[str] = Field(None, max_length=10)
    conversation_id: Optional[str] = None
    context: Optional[Dict[str, Any]] = None


class AIAgentResponse(BaseModel):
    response: str
    conversation_id: str
    mode: Optional[ConversationMode] = None
    properties_suggested: Optional[List[PropertyPublicItem]] = None
    # Same shape as catalogue search: each listing carries its property brief.
    listings_suggested: Optional[List[ListingSearchItem]] = None
    intent_detected: Optional[str] = None
    actions_taken: Optional[List[Dict[str, Any]]] = None
    follow_up_questions: Optional[List[str]] = None
    # Provenance. /ai/chat composes its reply from a keyword-matched template, so
    # ai_generated is False and generated_by names what actually ran. Same value as
    # /ai/generate-listing reports (see generate_listing_content).
    ai_generated: bool = False
    generated_by: str = "template"
    # None until a model is wired into /ai/chat; the console reads this instead of
    # inferring a provider from the reply sounding fluent.
    model_used: Optional[str] = None
    # False until the matcher filters by the asker's words: the listings attached
    # to a reply are the healthiest ACTIVE rows of the public catalogue, not results
    # selected by city/BHK. Saying so here is what stops the reply reading as a
    # search it never performed.
    listings_filtered_by_query: bool = False


class AgentActionCreate(BaseModel):
    """Proposal only — creating this never executes anything. A human must
    approve the returned PENDING action before its effect is carried out."""
    action_type: str = Field(..., min_length=1, max_length=50)
    payload: Dict[str, Any] = Field(default_factory=dict)
    conversation_id: Optional[str] = None


class AgentActionResponse(ORMModel):
    id: str
    conversation_id: Optional[str] = None
    user_id: str
    workspace_id: Optional[str] = None
    action_type: str
    payload: Dict[str, Any]
    status: AgentActionStatus
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    created_at: datetime
    decided_at: Optional[datetime] = None


# ═══════════════════════════════════════════════════════════════════════════
# VALUATION SCHEMAS
# ═══════════════════════════════════════════════════════════════════════════


class ValuationRequest(BaseModel):
    property_id: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    country_code: Optional[str] = Field(None, min_length=2, max_length=2)
    state_code: Optional[str] = Field(None, max_length=16, description="Indian state code for statutory charges")
    construction_stage: Optional[str] = Field(None, description="ready | under_construction (GST applies to the latter)")
    property_type: Optional[PropertyType] = None
    bedrooms: Optional[int] = Field(None, ge=0)
    area_sqft: Optional[float] = Field(None, gt=0)
    floor: Optional[int] = None
    building_age: Optional[int] = Field(None, ge=0)
    furnishing: Optional[str] = None


class AllInCostResponse(BaseModel):
    property_price: float
    stamp_duty: float
    registration_fee: float
    legal_fees: float
    agent_commission: float
    other_charges: float
    total_cost: float
    currency: str
    breakdown_notes: List[str] = Field(default_factory=list)
    # Jurisdiction extras surfaced for a zero-surprise breakdown. Additive/optional
    # so existing consumers keep working. gst is added to total; tds is withheld
    # from the consideration (credited to the seller), so it is shown but NOT in total.
    gst: Optional[float] = None
    tds: Optional[float] = None
    state_code: Optional[str] = None
    construction_stage: Optional[str] = None


class ValuationResponse(BaseModel):
    estimated_value: float
    currency: str
    confidence: str = Field(..., pattern="^(high|medium|low)$")
    confidence_basis: Optional[str] = None
    price_range_low: float
    price_range_high: float
    price_per_sqft: float
    comparables_count: int
    methodology: str
    # widened to allow an honest 'insufficient_history' when no verified price
    # data exists, instead of forcing a fabricated rising/stable/falling claim
    market_trend: str = Field(..., pattern="^(rising|stable|falling|insufficient_history)$")
    price_trend_change_pct: Optional[float] = None
    data_source: Optional[str] = None
    all_in_cost: Optional[AllInCostResponse] = None


# ═══════════════════════════════════════════════════════════════════════════
# DASHBOARD / ANALYTICS SCHEMAS
# ═══════════════════════════════════════════════════════════════════════════


class DashboardStats(BaseModel):
    total_listings: int
    active_leads: int
    deals_in_progress: int
    deals_closed_month: int
    revenue_month: float
    avg_closing_days: float
    conversion_rate: float


class MarketInsight(BaseModel):
    locality: str
    avg_price_sqft: float
    price_trend: str
    demand_score: float
    supply_count: int
    days_on_market_avg: float
