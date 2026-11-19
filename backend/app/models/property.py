"""Property & Listing domain models for the Teyrano real estate platform.

Covers properties, listings, media, documents, verification events,
and resident reviews — designed for international (multi-country) usage.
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

class PropertyType(str, enum.Enum):
    APARTMENT = "apartment"
    VILLA = "villa"
    PLOT = "plot"
    COMMERCIAL_OFFICE = "commercial_office"
    COMMERCIAL_RETAIL = "commercial_retail"
    INDUSTRIAL = "industrial"
    FARMHOUSE = "farmhouse"
    PENTHOUSE = "penthouse"
    STUDIO = "studio"
    WAREHOUSE = "warehouse"
    CO_WORKING = "co_working"
    OTHER = "other"


class ListingType(str, enum.Enum):
    SALE = "sale"
    RENT = "rent"
    LEASE = "lease"
    CO_LIVING = "co_living"
    SHORT_TERM = "short_term"


class ListingStatus(str, enum.Enum):
    DRAFT = "draft"
    ACTIVE = "active"
    UNDER_OFFER = "under_offer"
    SOLD = "sold"
    RENTED = "rented"
    EXPIRED = "expired"
    WITHDRAWN = "withdrawn"
    SUSPENDED = "suspended"


class VerificationLevel(str, enum.Enum):
    SELF_DECLARED = "self_declared"
    DOCUMENT_UPLOADED = "document_uploaded"
    SOURCE_CHECKED = "source_checked"
    PROFESSIONAL_REVIEWED = "professional_reviewed"
    EXCEPTION = "exception"


class MediaType(str, enum.Enum):
    PHOTO = "photo"
    VIDEO = "video"
    FLOOR_PLAN = "floor_plan"
    VIRTUAL_TOUR_360 = "virtual_tour_360"
    DRONE = "drone"
    DOCUMENT_SCAN = "document_scan"


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class Country(Base):
    __tablename__ = "countries"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    code = Column(String(2), unique=True, nullable=False, index=True)  # ISO 3166-1 alpha-2
    currency_code = Column(String(10), nullable=True)
    currency_symbol = Column(String(10), nullable=True)
    phone_code = Column(String(10), nullable=True)
    timezone = Column(String(50), nullable=True)
    regulations_json = Column(JSON, nullable=True)
    stamp_duty_rules = Column(JSON, nullable=True)
    supported = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    regions = relationship("Region", back_populates="country", cascade="all, delete-orphan")
    properties = relationship("Property", back_populates="country")


class Region(Base):
    __tablename__ = "regions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    country_id = Column(String(36), ForeignKey("countries.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    state_province = Column(String(255), nullable=True)
    city = Column(String(255), nullable=True)
    locality = Column(String(255), nullable=True)
    pin_postal_code = Column(String(20), nullable=True)
    geo_lat = Column(Float, nullable=True)
    geo_lng = Column(Float, nullable=True)
    avg_price_sqft = Column(Float, nullable=True)
    demand_score = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    country = relationship("Country", back_populates="regions")
    properties = relationship("Property", back_populates="region")


class Property(Base):
    __tablename__ = "properties"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    owner_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    country_id = Column(String(36), ForeignKey("countries.id", ondelete="SET NULL"), nullable=True)
    region_id = Column(String(36), ForeignKey("regions.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(500), nullable=False)
    address_line1 = Column(String(500), nullable=True)
    address_line2 = Column(String(500), nullable=True)
    city = Column(String(255), nullable=True)
    state_province = Column(String(255), nullable=True)
    postal_code = Column(String(20), nullable=True)
    country_code = Column(String(2), nullable=True)
    geo_lat = Column(Float, nullable=True)
    geo_lng = Column(Float, nullable=True)
    property_type = Column(SQLEnum(PropertyType), nullable=False)
    bedrooms = Column(Integer, nullable=True)
    bathrooms = Column(Integer, nullable=True)
    balconies = Column(Integer, nullable=True)
    carpet_area_sqft = Column(Float, nullable=True)
    built_up_area_sqft = Column(Float, nullable=True)
    plot_area_sqft = Column(Float, nullable=True)
    floor_number = Column(Integer, nullable=True)
    total_floors = Column(Integer, nullable=True)
    facing = Column(String(50), nullable=True)
    building_age_years = Column(Integer, nullable=True)
    furnishing = Column(String(20), nullable=True)  # unfurnished / semi / fully
    parking_covered = Column(Integer, nullable=True)
    parking_open = Column(Integer, nullable=True)
    amenities = Column(JSON, nullable=True)  # list of amenity strings
    society_name = Column(String(255), nullable=True)
    oc_cc_status = Column(String(50), nullable=True)
    rera_id = Column(String(100), nullable=True)
    rera_authority = Column(String(100), nullable=True)
    rera_verified_date = Column(String(50), nullable=True)
    rera_verification_source = Column(String(255), nullable=True)
    project_approvals = Column(JSON, default=list, nullable=True)
    handover_timeline = Column(String(100), nullable=True)
    description = Column(Text, nullable=True)
    is_verified = Column(Boolean, default=False, nullable=False)
    verification_level = Column(
        SQLEnum(VerificationLevel), default=VerificationLevel.SELF_DECLARED, nullable=False,
    )
    trust_score = Column(Float, default=0, nullable=False)
    # Provenance (S25 -> S12): which consent-only intake batch put this home here.
    # NULL means nobody imported it - a hand-created home has no assertion behind it,
    # and a reviewer has to be able to see that difference rather than have one
    # invented. The batch's own ``report`` JSON cannot answer "which file did this
    # house come from" at queue speed, so the link lives on the row.
    listing_import_id = Column(
        String(36), ForeignKey("listing_imports.id", ondelete="SET NULL"),
        nullable=True, index=True,
    )
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    # Relationships
    owner = relationship("User", foreign_keys=[owner_id])
    country = relationship("Country", back_populates="properties")
    region = relationship("Region", back_populates="properties")
    listings = relationship("Listing", back_populates="property", cascade="all, delete-orphan")
    media = relationship("PropertyMedia", back_populates="property", cascade="all, delete-orphan")
    documents = relationship("PropertyDocument", back_populates="property", cascade="all, delete-orphan")
    verifications = relationship("VerificationEvent", back_populates="property", cascade="all, delete-orphan")
    reviews = relationship("ResidentReview", back_populates="property", cascade="all, delete-orphan")


class PropertyMedia(Base):
    __tablename__ = "property_media"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    property_id = Column(String(36), ForeignKey("properties.id", ondelete="CASCADE"), nullable=False)
    media_type = Column(SQLEnum(MediaType), nullable=False)
    url = Column(Text, nullable=False)
    thumbnail_url = Column(String(500), nullable=True)
    original_storage_path = Column(String(1024), nullable=True)
    display_storage_path = Column(String(1024), nullable=True)
    caption = Column(String(500), nullable=True)
    sort_order = Column(Integer, default=0, nullable=False)
    is_primary = Column(Boolean, default=False, nullable=False)
    ai_quality_score = Column(Float, nullable=True)
    geo_tagged = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    property = relationship("Property", back_populates="media")


class Listing(Base):
    __tablename__ = "listings"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    property_id = Column(String(36), ForeignKey("properties.id", ondelete="CASCADE"), nullable=False)
    seller_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    agent_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    listing_type = Column(SQLEnum(ListingType), nullable=False)
    asking_price = Column(Float, nullable=False)
    currency = Column(String(10), default="USD", nullable=False)
    price_per_sqft = Column(Float, nullable=True)
    is_negotiable = Column(Boolean, default=True, nullable=False)
    deposit_amount = Column(Float, nullable=True)
    maintenance_monthly = Column(Float, nullable=True)
    status = Column(SQLEnum(ListingStatus), default=ListingStatus.DRAFT, nullable=False)
    listing_health_score = Column(Float, default=0, nullable=False)
    ai_description = Column(Text, nullable=True)
    ai_description_local = Column(Text, nullable=True)
    video_tour_url = Column(String(500), nullable=True)
    virtual_tour_url = Column(String(500), nullable=True)
    view_count = Column(Integer, default=0, nullable=False)
    inquiry_count = Column(Integer, default=0, nullable=False)
    featured = Column(Boolean, default=False, nullable=False)
    # Seller bid-to-promote: a paid placement signal. Higher active bid ranks
    # the listing above organic results in global public search. promotion_bid
    # is denominated in promotion_currency (defaults to the listing currency);
    # a null/zero bid or an expired window means no boost. Amounts are never
    # exposed publicly — only the derived is_promoted badge is.
    promotion_bid = Column(Float, default=0, nullable=False)
    promotion_currency = Column(String(10), default="USD", nullable=False)
    promotion_expires_at = Column(DateTime(timezone=True), nullable=True)
    freshness_expiry = Column(DateTime(timezone=True), nullable=True)
    duplicate_flagged = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    @property
    def is_promoted(self) -> bool:
        """True while a positive bid is still inside its active window.
        SQLite hands back naive datetimes, so normalize before comparing."""
        if not self.promotion_bid or self.promotion_bid <= 0 or not self.promotion_expires_at:
            return False
        expires = self.promotion_expires_at
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        return expires > utc_now()

    # Relationships
    property = relationship("Property", back_populates="listings")
    seller = relationship("User", foreign_keys=[seller_id])
    agent = relationship("User", foreign_keys=[agent_id])
    leads = relationship("Lead", back_populates="listing")
    visits = relationship("SiteVisit", back_populates="listing")
    offers = relationship("Offer", back_populates="listing")


class PropertyDocument(Base):
    __tablename__ = "property_documents"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    property_id = Column(String(36), ForeignKey("properties.id", ondelete="CASCADE"), nullable=False)
    uploaded_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    document_type = Column(String(50), nullable=False)  # title_deed, encumbrance_cert, etc.
    file_url = Column(Text, nullable=False)
    file_name = Column(String(500), nullable=False)
    file_size = Column(Integer, nullable=True)
    verification_level = Column(
        SQLEnum(VerificationLevel), default=VerificationLevel.SELF_DECLARED, nullable=False,
    )
    verified_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    verified_at = Column(DateTime(timezone=True), nullable=True)
    source_name = Column(String(255), nullable=True)
    source_date = Column(DateTime(timezone=True), nullable=True)
    expiry_date = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)
    is_confidential = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    property = relationship("Property", back_populates="documents")
    uploader = relationship("User", foreign_keys=[uploaded_by])
    verifier = relationship("User", foreign_keys=[verified_by])


class VerificationEvent(Base):
    __tablename__ = "verification_events"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    property_id = Column(String(36), ForeignKey("properties.id", ondelete="CASCADE"), nullable=False)
    field_verified = Column(String(255), nullable=False)
    evidence_level = Column(SQLEnum(VerificationLevel), nullable=False)
    source_name = Column(String(255), nullable=True)
    source_type = Column(String(100), nullable=True)
    source_date = Column(DateTime(timezone=True), nullable=True)
    reviewer_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    confidence = Column(String(20), nullable=True)  # high / medium / low
    limitations = Column(Text, nullable=True)
    raw_data = Column(JSON, nullable=True)
    verified_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=True)

    property = relationship("Property", back_populates="verifications")
    reviewer = relationship("User", foreign_keys=[reviewer_id])


class ResidentReview(Base):
    __tablename__ = "resident_reviews"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    property_id = Column(String(36), ForeignKey("properties.id", ondelete="CASCADE"), nullable=False)
    reviewer_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    is_verified_resident = Column(Boolean, default=False, nullable=False)
    water_rating = Column(Integer, nullable=True)
    electricity_rating = Column(Integer, nullable=True)
    security_rating = Column(Integer, nullable=True)
    connectivity_rating = Column(Integer, nullable=True)
    noise_level = Column(String(50), nullable=True)
    parking_reality = Column(Text, nullable=True)
    maintenance_experience = Column(Text, nullable=True)
    overall_rating = Column(Float, nullable=True)
    review_text = Column(Text, nullable=True)
    is_anonymous = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    property = relationship("Property", back_populates="reviews")
    reviewer = relationship("User", foreign_keys=[reviewer_id])


class BuyerCollection(Base):
    __tablename__ = "buyer_collections"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    color = Column(String(20), default="emerald", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    workspace = relationship("Workspace")
    user = relationship("User")
    saved_listings = relationship("SavedListing", back_populates="collection")


class SavedListing(Base):
    __tablename__ = "saved_listings"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    listing_id = Column(String(36), ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    collection_id = Column(String(36), ForeignKey("buyer_collections.id", ondelete="SET NULL"), nullable=True, index=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    __table_args__ = (
        UniqueConstraint("workspace_id", "user_id", "listing_id", name="uq_saved_listing_user_workspace"),
    )

    workspace = relationship("Workspace")
    user = relationship("User")
    listing = relationship("Listing")
    collection = relationship("BuyerCollection", back_populates="saved_listings")


class PropertyBrief(Base):
    __tablename__ = "property_briefs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    listing_id = Column(String(36), ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by_user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    agreed_price = Column(Float, nullable=False)
    currency = Column(String(3), default="INR", nullable=False)
    target_handover_date = Column(String(50), nullable=True)
    earnest_deposit_pct = Column(Float, default=10.0, nullable=False)
    included_inventory = Column(JSON, default=list, nullable=False)
    maintenance_dues_cleared = Column(Boolean, default=False, nullable=False)
    buyer_assumptions = Column(Text, nullable=True)
    seller_notes = Column(Text, nullable=True)
    status = Column(String(50), default="draft", nullable=False)  # draft, proposed, agreed
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    workspace = relationship("Workspace")
    listing = relationship("Listing")
    creator = relationship("User")


class ViewingRequest(Base):
    __tablename__ = "viewing_requests"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True)
    listing_id = Column(String(36), ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    buyer_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    host_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    viewing_type = Column(String(20), default="in_person", nullable=False)  # in_person, virtual
    preferred_slot_1 = Column(String(100), nullable=False)
    preferred_slot_2 = Column(String(100), nullable=True)
    buyer_notes = Column(Text, nullable=True)
    status = Column(String(30), default="pending", nullable=False)  # pending, accepted, rescheduled, declined
    confirmed_slot = Column(String(100), nullable=True)
    host_response_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    workspace = relationship("Workspace")
    listing = relationship("Listing")
    buyer = relationship("User", foreign_keys=[buyer_id])
    host = relationship("User", foreign_keys=[host_user_id])


class ListingReport(Base):
    __tablename__ = "listing_reports"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    listing_id = Column(String(36), ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    reporter_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    reason_category = Column(String(50), nullable=False)  # incorrect_price, fake_photos, expired_permit, unresponsive_seller, other
    details = Column(Text, nullable=False)
    status = Column(String(30), default="pending", nullable=False)  # pending, reviewed, dismissed, action_taken
    admin_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    listing = relationship("Listing")
    reporter = relationship("User")

