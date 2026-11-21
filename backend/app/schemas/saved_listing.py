"""Schemas for buyer saved listings / wishlist (S07)."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class SavedListingCreate(BaseModel):
    notes: Optional[str] = Field(default=None, max_length=2000)
    collection_id: Optional[str] = Field(default=None, max_length=36)


class SavedListingUpdateNotes(BaseModel):
    notes: Optional[str] = Field(default=None, max_length=2000)
    collection_id: Optional[str] = Field(default=None, max_length=36)


class BuyerCollectionCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    color: Optional[str] = Field(default="emerald", max_length=20)


class BuyerCollectionUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    color: Optional[str] = Field(default=None, max_length=20)


class BuyerCollectionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    description: Optional[str] = None
    color: str = "emerald"
    item_count: int = 0
    created_at: datetime


class AssignCollectionRequest(BaseModel):
    collection_id: Optional[str] = Field(default=None, max_length=36)


class SavedListingStatus(BaseModel):
    is_saved: bool
    saved_at: Optional[datetime] = None
    notes: Optional[str] = None
    collection_id: Optional[str] = None


class SavedListingItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    listing_id: str
    property_id: str
    title: str
    city: str
    country_code: str
    asking_price: float
    currency: str
    property_type: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    carpet_area_sqft: Optional[float] = None
    status: str
    notes: Optional[str] = None
    collection_id: Optional[str] = None
    collection_name: Optional[str] = None
    checks_passed: int = 0
    checks_filed: int = 0
    checks_total: int = 7
    # Slice S42: Enriched benchmark, payment scheme, and title chain
    submarket_registry_median_sqft: Optional[float] = None
    premium_vs_registry_pct: Optional[float] = None
    valuation_status: Optional[str] = None
    payment_scheme_type: Optional[str] = None
    estimated_down_payment: Optional[float] = None
    estimated_handover_payment: Optional[float] = None
    title_chain_verdict: Optional[str] = None
    title_chain_headline: Optional[str] = None
    listed_on: Optional[str] = None
    saved_at: datetime


class SavedHomesComparisonRequest(BaseModel):
    listing_ids: list[str] = Field(..., min_length=2, max_length=4, description="2 to 4 listing IDs to compare")
    buyer_nationality: Optional[str] = Field(default=None, max_length=10)


class ComparisonPropertyItem(BaseModel):
    listing_id: str
    property_id: str
    title: str
    city: str
    country_code: str
    state_province: Optional[str] = None
    asking_price: float
    currency: str
    price_per_sqft: Optional[float] = None
    property_type: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    carpet_area_sqft: Optional[float] = None
    status: str
    notes: Optional[str] = None
    is_saved: bool = False
    checks_passed: int = 0
    checks_filed: int = 0
    checks_total: int = 7
    # Slice S42: Enriched benchmark, payment scheme, and title chain
    submarket_registry_median_sqft: Optional[float] = None
    premium_vs_registry_pct: Optional[float] = None
    valuation_status: Optional[str] = None
    payment_scheme_type: Optional[str] = None
    estimated_down_payment: Optional[float] = None
    estimated_handover_payment: Optional[float] = None
    title_chain_verdict: Optional[str] = None
    title_chain_headline: Optional[str] = None


class ComparisonCheckDetail(BaseModel):
    passed: Optional[bool] = None
    filed: bool = False
    source: Optional[str] = None
    verified_at: Optional[str] = None


class ComparisonCheckRow(BaseModel):
    key: str
    label: str
    checks_by_listing: dict[str, ComparisonCheckDetail]


class ComparisonAllInCostRow(BaseModel):
    listing_id: str
    currency: str
    property_price: float
    stamp_duty: float
    registration_fee: float
    gst: float
    tds_withheld: float
    total_cost: float
    provenance: list[str]


class ComparisonMetricsDelta(BaseModel):
    lowest_price_listing_id: Optional[str] = None
    lowest_price_per_sqft_listing_id: Optional[str] = None
    largest_area_listing_id: Optional[str] = None
    highest_checks_passed_listing_id: Optional[str] = None
    best_value_benchmark_listing_id: Optional[str] = None


class SavedHomesComparisonResponse(BaseModel):
    properties: list[ComparisonPropertyItem]
    verification_matrix: list[ComparisonCheckRow]
    all_in_costs: list[ComparisonAllInCostRow]
    deltas: ComparisonMetricsDelta

