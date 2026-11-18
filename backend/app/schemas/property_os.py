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


# ═══════════════════════════════════════════════════════════════════════════
# PROPERTY & LISTING SCHEMAS
# ═══════════════════════════════════════════════════════════════════════════


# ---- Country / Region ----------------------------------------------------


class CountryResponse(ORMModel):
    id: str
    name: str
    code: str
    currency_code: Optional[str] = None
    currency_symbol: Optional[str] = None
    phone_code: Optional[str] = None
    timezone: Optional[str] = None
    regulations_json: Optional[Dict[str, Any]] = None
    stamp_duty_rules: Optional[Dict[str, Any]] = None
    supported: bool
    created_at: datetime


class RegionCreate(BaseModel):
    country_id: str = Field(..., min_length=36, max_length=36)
    name: str = Field(..., min_length=1, max_length=255)
    state_province: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=255)
    locality: Optional[str] = Field(None, max_length=255)
    pin_postal_code: Optional[str] = Field(None, max_length=20)
    geo_lat: Optional[float] = None
    geo_lng: Optional[float] = None
    avg_price_sqft: Optional[float] = None
    demand_score: Optional[float] = None


class RegionResponse(ORMModel):
    id: str
    country_id: str
    name: str
    state_province: Optional[str] = None
    city: Optional[str] = None
    locality: Optional[str] = None
    pin_postal_code: Optional[str] = None
    geo_lat: Optional[float] = None
    geo_lng: Optional[float] = None
    avg_price_sqft: Optional[float] = None
    demand_score: Optional[float] = None
    created_at: datetime


# ---- Property Media -------------------------------------------------------


class PropertyMediaCreate(BaseModel):
    property_id: str = Field(..., min_length=36, max_length=36)
    media_type: MediaType
    url: str = Field(..., min_length=1)
    thumbnail_url: Optional[str] = None
    caption: Optional[str] = Field(None, max_length=500)
    sort_order: int = 0
    is_primary: bool = False


class PropertyMediaResponse(ORMModel):
    id: str
    property_id: str
    media_type: MediaType
    url: str
    thumbnail_url: Optional[str] = None
    caption: Optional[str] = None
    sort_order: int
    is_primary: bool
    ai_quality_score: Optional[float] = None
    geo_tagged: bool
    created_at: datetime


class PropertyPhotoUploadResponse(PropertyMediaResponse):
    """Photo metadata plus the owner-only route for its unchanged source bytes."""
    original_url: str


# ---- Property Document ----------------------------------------------------


class PropertyDocumentCreate(BaseModel):
    property_id: str = Field(..., min_length=36, max_length=36)
    document_type: str = Field(..., min_length=1, max_length=50)
    file_url: str = Field(..., min_length=1)
    file_name: str = Field(..., min_length=1, max_length=500)
    file_size: Optional[int] = None
    source_name: Optional[str] = Field(None, max_length=255)
    source_date: Optional[datetime] = None
    expiry_date: Optional[datetime] = None
    notes: Optional[str] = None
    is_confidential: bool = False


class PropertyDocumentUpdate(BaseModel):
    document_type: Optional[str] = Field(None, max_length=50)
    file_url: Optional[str] = None
    file_name: Optional[str] = Field(None, max_length=500)
    file_size: Optional[int] = None
    verification_level: Optional[VerificationLevel] = None
    source_name: Optional[str] = Field(None, max_length=255)
    source_date: Optional[datetime] = None
    expiry_date: Optional[datetime] = None
    notes: Optional[str] = None
    is_confidential: Optional[bool] = None


class PropertyDocumentResponse(ORMModel):
    id: str
    property_id: str
    uploaded_by: Optional[str] = None
    document_type: str
    file_url: str
    file_name: str
    file_size: Optional[int] = None
    verification_level: VerificationLevel
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    source_name: Optional[str] = None
    source_date: Optional[datetime] = None
    expiry_date: Optional[datetime] = None
    notes: Optional[str] = None
    is_confidential: bool
    created_at: datetime


class PropertyDocumentPublicBrief(ORMModel):
    """An evidence document as it may appear on a route open to anyone.

    No ``file_url``, ``file_name``, ``uploaded_by``, ``verified_by`` or ``notes``:
    a document pointer is where the owner's title deed sits, a filename commonly
    carries the owner's name, and the two id fields are personal identifiers. The
    public question about a document is *has this been verified*, answered here by
    the type, the level and the date.
    """
    id: str
    property_id: str
    document_type: str
    verification_level: VerificationLevel
    source_name: Optional[str] = None
    source_date: Optional[datetime] = None
    verified_at: Optional[datetime] = None
    expiry_date: Optional[datetime] = None


# ---- Verification Event ---------------------------------------------------


class VerificationEventCreate(BaseModel):
    property_id: str = Field(..., min_length=36, max_length=36)
    field_verified: str = Field(..., min_length=1, max_length=255)
    evidence_level: VerificationLevel
    source_name: Optional[str] = Field(None, max_length=255)
    source_type: Optional[str] = Field(None, max_length=100)
    source_date: Optional[datetime] = None
    confidence: Optional[str] = Field(None, pattern="^(high|medium|low)$")
    limitations: Optional[str] = None
    raw_data: Optional[Dict[str, Any]] = None
    expires_at: Optional[datetime] = None


class VerificationEventResponse(ORMModel):
    id: str
    property_id: str
    field_verified: str
    evidence_level: VerificationLevel
    source_name: Optional[str] = None
    source_type: Optional[str] = None
    source_date: Optional[datetime] = None
    reviewer_id: Optional[str] = None
    confidence: Optional[str] = None
    limitations: Optional[str] = None
    raw_data: Optional[Dict[str, Any]] = None
    verified_at: datetime
    expires_at: Optional[datetime] = None


class VerificationEventPublicItem(ORMModel):
    """A recorded registry check, minus ``reviewer_id`` and ``raw_data``.

    ``raw_data`` is whatever the source returned - names, plot numbers, survey
    fragments - and none of it is screened on the way in, so it cannot be
    published wholesale. ``reviewer_id`` is a user id; the check's provenance is
    carried by ``source_name``/``source_type``, which is what a buyer reads
    anyway. ``limitations`` stays: hiding what a check did not establish is the
    one thing the honesty contract forbids."""
    id: str
    property_id: str
    field_verified: str
    evidence_level: VerificationLevel
    source_name: Optional[str] = None
    source_type: Optional[str] = None
    source_date: Optional[datetime] = None
    confidence: Optional[str] = None
    limitations: Optional[str] = None
    verified_at: datetime
    expires_at: Optional[datetime] = None


# ---- Resident Review ------------------------------------------------------


class ResidentReviewCreate(BaseModel):
    property_id: str = Field(..., min_length=36, max_length=36)
    water_rating: Optional[int] = Field(None, ge=1, le=5)
    electricity_rating: Optional[int] = Field(None, ge=1, le=5)
    security_rating: Optional[int] = Field(None, ge=1, le=5)
    connectivity_rating: Optional[int] = Field(None, ge=1, le=5)
    noise_level: Optional[str] = Field(None, max_length=50)
    parking_reality: Optional[str] = None
    maintenance_experience: Optional[str] = None
    overall_rating: Optional[float] = Field(None, ge=1.0, le=5.0)
    review_text: Optional[str] = None
    is_anonymous: bool = False


class ResidentReviewResponse(ORMModel):
    id: str
    property_id: str
    reviewer_id: str
    is_verified_resident: bool
    water_rating: Optional[int] = None
    electricity_rating: Optional[int] = None
    security_rating: Optional[int] = None
    connectivity_rating: Optional[int] = None
    noise_level: Optional[str] = None
    parking_reality: Optional[str] = None
    maintenance_experience: Optional[str] = None
    overall_rating: Optional[float] = None
    review_text: Optional[str] = None
    is_anonymous: bool
    created_at: datetime


class ResidentReviewPublicItem(ORMModel):
    """A resident's account of living here, without the reviewer's user id.

    A review can be marked ``is_anonymous`` and still have carried ``reviewer_id``
    on the public feed, which is the opposite of anonymous; no caller on this route
    needs to know who wrote it, and an id lets a stranger follow one resident's
    history across homes."""
    id: str
    property_id: str
    is_verified_resident: bool
    water_rating: Optional[int] = None
    electricity_rating: Optional[int] = None
    security_rating: Optional[int] = None
    connectivity_rating: Optional[int] = None
    noise_level: Optional[str] = None
    parking_reality: Optional[str] = None
    maintenance_experience: Optional[str] = None
    overall_rating: Optional[float] = None
    review_text: Optional[str] = None
    is_anonymous: bool
    created_at: datetime


# ---- Property -------------------------------------------------------------


class PropertyCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    address_line1: str = Field(..., min_length=1, max_length=500)
    address_line2: Optional[str] = Field(None, max_length=500)
    city: str = Field(..., min_length=1, max_length=255)
    state_province: str = Field(..., min_length=1, max_length=255)
    postal_code: str = Field(..., min_length=1, max_length=20)
    country_code: str = Field(..., min_length=2, max_length=2)
    geo_lat: Optional[float] = None
    geo_lng: Optional[float] = None
    property_type: PropertyType
    bedrooms: Optional[int] = Field(None, ge=0)
    bathrooms: Optional[int] = Field(None, ge=0)
    balconies: Optional[int] = Field(None, ge=0)
    carpet_area_sqft: Optional[float] = Field(None, gt=0)
    built_up_area_sqft: Optional[float] = Field(None, gt=0)
    plot_area_sqft: Optional[float] = Field(None, gt=0)
    floor_number: Optional[int] = None
    total_floors: Optional[int] = Field(None, ge=0)
    facing: Optional[str] = Field(None, max_length=50)
    building_age_years: Optional[int] = Field(None, ge=0)
    furnishing: Optional[str] = Field(None, max_length=20)
    parking_covered: Optional[int] = Field(None, ge=0)
    parking_open: Optional[int] = Field(None, ge=0)
    amenities: Optional[List[str]] = Field(default_factory=list)
    society_name: Optional[str] = Field(None, max_length=255)
    oc_cc_status: Optional[str] = Field(None, max_length=50)
    rera_id: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None


class PropertyUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=500)
    address_line1: Optional[str] = Field(None, max_length=500)
    address_line2: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=255)
    state_province: Optional[str] = Field(None, max_length=255)
    postal_code: Optional[str] = Field(None, max_length=20)
    country_code: Optional[str] = Field(None, min_length=2, max_length=2)
    geo_lat: Optional[float] = None
    geo_lng: Optional[float] = None
    property_type: Optional[PropertyType] = None
    bedrooms: Optional[int] = Field(None, ge=0)
    bathrooms: Optional[int] = Field(None, ge=0)
    balconies: Optional[int] = Field(None, ge=0)
    carpet_area_sqft: Optional[float] = Field(None, gt=0)
    built_up_area_sqft: Optional[float] = Field(None, gt=0)
    plot_area_sqft: Optional[float] = Field(None, gt=0)
    floor_number: Optional[int] = None
    total_floors: Optional[int] = Field(None, ge=0)
    facing: Optional[str] = Field(None, max_length=50)
    building_age_years: Optional[int] = Field(None, ge=0)
    furnishing: Optional[str] = Field(None, max_length=20)
    parking_covered: Optional[int] = Field(None, ge=0)
    parking_open: Optional[int] = Field(None, ge=0)
    amenities: Optional[List[str]] = None
    society_name: Optional[str] = Field(None, max_length=255)
    oc_cc_status: Optional[str] = Field(None, max_length=50)
    rera_id: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None


class PropertyPublicItem(ORMModel):
    """A property as it may appear on a route open to anyone.

    Deliberately no ``owner_id``, ``country_id``/``region_id``, ``address_line1``,
    ``address_line2``, ``postal_code``, ``geo_lat``/``geo_lng`` or ``society_name``:
    this is the whitelist ``dump_inventory.py`` already applies to the pages it
    publishes, because a street address, exact coordinates and a stable owner id
    are personal data about a person rather than facts about a home on the market.
    ``rera_id`` stays - a registration number is a public permit a buyer can look
    up at the regulator either way.
    """
    id: str
    title: str
    city: Optional[str] = None
    state_province: Optional[str] = None
    country_code: Optional[str] = None
    property_type: PropertyType
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    balconies: Optional[int] = None
    carpet_area_sqft: Optional[float] = None
    built_up_area_sqft: Optional[float] = None
    plot_area_sqft: Optional[float] = None
    floor_number: Optional[int] = None
    total_floors: Optional[int] = None
    facing: Optional[str] = None
    building_age_years: Optional[int] = None
    furnishing: Optional[str] = None
    parking_covered: Optional[int] = None
    parking_open: Optional[int] = None
    amenities: Optional[List[str]] = None
    oc_cc_status: Optional[str] = None
    rera_id: Optional[str] = None
    description: Optional[str] = None
    is_verified: bool
    verification_level: VerificationLevel
    trust_score: float
    created_at: datetime
    updated_at: datetime


class PropertyResponse(PropertyPublicItem):
    """The owner-facing row: everything public, plus what a stranger must not read.

    Served only where the caller is the owner of this property (the create and
    update responses) - never from a browse route. ``GET /privacy/exports`` is the
    route for an owner to read all of their own data back.
    """
    owner_id: str
    country_id: Optional[str] = None
    region_id: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    postal_code: Optional[str] = None
    geo_lat: Optional[float] = None
    geo_lng: Optional[float] = None
    society_name: Optional[str] = None


class ListingPropertyBrief(ORMModel):
    """Minimal property attributes embedded in public listing search results so
    catalogue cards can render title/location/specs without an N+1 fetch. Only
    eager-loaded relations are serialized, so it is used by the search/featured
    endpoints (which ``selectinload(Listing.property)``), never by create/update."""
    id: str
    title: str
    city: Optional[str] = None
    state_province: Optional[str] = None
    country_code: Optional[str] = None
    property_type: PropertyType
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    carpet_area_sqft: Optional[float] = None
    built_up_area_sqft: Optional[float] = None
    facing: Optional[str] = None
    furnishing: Optional[str] = None
    # Deliberately no society_name / owner_id / address / geo here: this brief is
    # serialized on public, unauthenticated endpoints, and a building name plus a
    # city is usually enough to locate the exact home. rera_id is a public permit
    # number, so it stays.
    rera_id: Optional[str] = None
    oc_cc_status: Optional[str] = None
    is_verified: bool
    verification_level: VerificationLevel
    trust_score: float


class PropertySearchRequest(BaseModel):
    country_code: Optional[str] = Field(None, min_length=2, max_length=2)
    city: Optional[str] = None
    locality: Optional[str] = None
    property_type: Optional[PropertyType] = None
    min_price: Optional[float] = Field(None, ge=0)
    max_price: Optional[float] = Field(None, ge=0)
    currency: str = "USD"
    min_bedrooms: Optional[int] = Field(None, ge=0)
    max_bedrooms: Optional[int] = Field(None, ge=0)
    min_area: Optional[float] = Field(None, ge=0)
    max_area: Optional[float] = Field(None, ge=0)
    furnishing: Optional[str] = None
    facing: Optional[str] = None
    sort_by: str = "relevance"
    page: int = Field(1, ge=1)
    page_size: int = Field(20, ge=1, le=100)
    geo_lat: Optional[float] = None
    geo_lng: Optional[float] = None
    radius_km: Optional[float] = Field(None, gt=0)


# ---- Listing --------------------------------------------------------------


class ListingCreate(BaseModel):
    property_id: str = Field(..., min_length=36, max_length=36)
    listing_type: ListingType
    asking_price: float = Field(..., gt=0)
    currency: str = "USD"
    price_per_sqft: Optional[float] = Field(None, gt=0)
    is_negotiable: bool = True
    deposit_amount: Optional[float] = Field(None, ge=0)
    maintenance_monthly: Optional[float] = Field(None, ge=0)


class ListingUpdate(BaseModel):
    listing_type: Optional[ListingType] = None
    asking_price: Optional[float] = Field(None, gt=0)
    currency: Optional[str] = None
    price_per_sqft: Optional[float] = Field(None, gt=0)
    is_negotiable: Optional[bool] = None
    deposit_amount: Optional[float] = Field(None, ge=0)
    maintenance_monthly: Optional[float] = Field(None, ge=0)
    status: Optional[ListingStatus] = None
    video_tour_url: Optional[str] = None
    virtual_tour_url: Optional[str] = None
    featured: Optional[bool] = None


class ListingResponse(ORMModel):
    id: str
    property_id: str
    seller_id: str
    agent_id: Optional[str] = None
    listing_type: ListingType
    asking_price: float
    currency: str
    price_per_sqft: Optional[float] = None
    is_negotiable: bool
    deposit_amount: Optional[float] = None
    maintenance_monthly: Optional[float] = None
    status: ListingStatus
    listing_health_score: float
    ai_description: Optional[str] = None
    ai_description_local: Optional[str] = None
    video_tour_url: Optional[str] = None
    virtual_tour_url: Optional[str] = None
    view_count: int
    inquiry_count: int
    featured: bool
    is_promoted: bool = False
    freshness_expiry: Optional[datetime] = None
    duplicate_flagged: bool
    created_at: datetime
    updated_at: datetime


class ListingOwnerItem(ListingResponse):
    """Owner/agent list row with the deliberately public-safe property brief."""
    property: Optional[ListingPropertyBrief] = None


# Forward-declared brief agent response (used before full AgentProfile schemas)
class AgentProfileBriefResponse(ORMModel):
    id: str
    display_name: str
    rating: float
    review_count: int
    deals_closed: int
    tier: AgentTier
    profile_photo_url: Optional[str] = None
    verified_at: Optional[datetime] = None


class PublicSellerBrief(ORMModel):
    """Public-safe seller identity.

    Deliberately excludes email, phone and is_admin: the listing detail endpoint
    is anonymous, so serializing ``UserResponse`` there published the seller's
    contact details and privileged flag to anyone."""
    id: str
    name: str


class ListingPublicItem(ORMModel):
    """A listing as it may appear on a public, unauthenticated endpoint.

    Same fields as ``ListingResponse`` minus ``seller_id``: a stable user id lets
    an anonymous caller correlate a seller's whole portfolio."""
    id: str
    property_id: str
    agent_id: Optional[str] = None
    listing_type: ListingType
    asking_price: float
    currency: str
    price_per_sqft: Optional[float] = None
    is_negotiable: bool
    deposit_amount: Optional[float] = None
    maintenance_monthly: Optional[float] = None
    status: ListingStatus
    listing_health_score: float
    ai_description: Optional[str] = None
    ai_description_local: Optional[str] = None
    video_tour_url: Optional[str] = None
    virtual_tour_url: Optional[str] = None
    view_count: int
    inquiry_count: int
    featured: bool
    is_promoted: bool = False
    freshness_expiry: Optional[datetime] = None
    duplicate_flagged: bool
    created_at: datetime


class ListingDetailResponse(ListingPublicItem):
    property: Optional[ListingPropertyBrief] = None
    seller: Optional[PublicSellerBrief] = None
    agent: Optional[AgentProfileBriefResponse] = None


class ListingSearchItem(ListingPublicItem):
    """Listing plus its embedded property brief, for the public catalogue."""
    property: Optional[ListingPropertyBrief] = None


class ListingSearchResults(BaseModel):
    results: List[ListingSearchItem] = Field(default_factory=list)
    total: int
    page: int
    page_size: int
    has_more: bool


class ListingPromoteRequest(BaseModel):
    """Seller-side bid-to-promote. A higher bid ranks the listing above
    organic results in public search for the chosen number of days."""
    bid_amount: float = Field(..., gt=0, description="Bid per promotion window (> 0)")
    days: int = Field(7, ge=1, le=90, description="Active window length in days")


class ListingPromotionStatusResponse(BaseModel):
    """Enriched seller view of their promotion, including competitive outbid rank."""
    listing_id: str
    bid: float
    currency: str
    expires_at: Optional[str] = None
    is_promoted: bool
    is_outbid: bool = False
    market_rank: Optional[int] = None
    total_promoted_in_market: int = 0
    leading_bid_in_market: Optional[float] = None
    leading_bid_currency: Optional[str] = None
    minimum_bid_to_lead: Optional[float] = None


class PromotionBenchmarkResponse(BaseModel):
    """City/market level benchmark for agents to see the leading bid to beat."""
    city: str
    total_active_promotions: int
    top_bid_amount: Optional[float] = None
    top_bid_currency: Optional[str] = None
    top_bid_usd_approx: Optional[float] = None
    minimum_bid_to_rank_first: float


# ---- Property Detail (composed) ------------------------------------------


class PropertyDetailResponse(PropertyPublicItem):
    """The public passport. Every embedded list here uses the public shape, so a
    document pointer, a registry raw payload or a reviewer id cannot be attached
    to it later by accident."""
    media: List[PropertyMediaResponse] = Field(default_factory=list)
    documents: List[PropertyDocumentPublicBrief] = Field(default_factory=list)
    verifications: List[VerificationEventPublicItem] = Field(default_factory=list)
    reviews: List[ResidentReviewPublicItem] = Field(default_factory=list)
    active_listing: Optional[ListingPublicItem] = None


# ═══════════════════════════════════════════════════════════════════════════
# CRM SCHEMAS
# ═══════════════════════════════════════════════════════════════════════════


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
