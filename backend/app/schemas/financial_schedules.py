"""Pydantic schemas for Square Yards-style Payment Schedules & Registry Price Benchmarks.
"""
from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict


class PaymentMilestone(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    milestone_index: int = Field(..., description="1-based sequence index")
    title: str = Field(..., description="Milestone stage title (e.g. Booking, Plinth, 5th Slab)")
    description: str = Field(..., description="Details on what construction stage triggers payment")
    percentage: float = Field(..., description="Percentage of base consideration due at this stage")
    base_amount: float = Field(..., description="Base consideration amount due")
    estimated_gst: float = Field(default=0.0, description="Statutory GST applicable on this stage if under-construction")
    total_due: float = Field(..., description="Total outflow for this milestone including statutory GST")
    cumulative_percentage: float = Field(..., description="Cumulative percentage paid to date")
    cumulative_total: float = Field(..., description="Cumulative total amount paid to date")
    estimated_timeline_month: int = Field(..., description="Estimated month from booking when milestone occurs")


class PaymentScheduleRequest(BaseModel):
    total_price: float = Field(..., gt=0, description="Base consideration / asking price")
    currency: str = Field(default="INR", max_length=10, description="ISO Currency code")
    plan_type: str = Field(default="standard_clp", description="standard_clp, possession_linked_20_80, ready_lump_sum")
    country_code: str = Field(default="IN", max_length=5, description="ISO Country code")
    state_code: Optional[str] = Field(default=None, max_length=10, description="State/province code")
    construction_stage: str = Field(default="under_construction", description="ready or under_construction")
    possession_months: int = Field(default=36, ge=1, le=72, description="Projected construction duration in months")


class PaymentScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    plan_type: str
    plan_name: str
    total_base_price: float
    total_statutory_gst: float
    total_milestone_payable: float
    currency: str
    milestones: List[PaymentMilestone]
    statutory_disclaimer: str
    provenance: List[str]


class YearlyPriceTrend(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    year: int
    registry_rate_sqft: float
    appreciation_yoy_pct: Optional[float] = None


class PriceBenchmarkRequest(BaseModel):
    asking_price: float = Field(..., gt=0, description="Listing asking price")
    built_up_sqft: float = Field(..., gt=0, description="Total built up area in square feet")
    city: str = Field(..., description="Target city (e.g. Dubai, Mumbai, Bengaluru, Austin, London)")
    submarket: Optional[str] = Field(default=None, description="Submarket neighborhood (e.g. Downtown Dubai, Whitefield, Bandra West)")
    currency: str = Field(default="AED", max_length=10, description="ISO Currency code")


class PriceBenchmarkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    city: str
    submarket: str
    currency: str
    asking_price_total: float
    built_up_sqft: float
    asking_price_per_sqft: float
    submarket_registry_median_sqft: float
    premium_vs_registry_pct: float
    valuation_status: str  # at_market, below_market, premium
    valuation_summary: str
    historical_trend_3yr: List[YearlyPriceTrend]
    provenance_note: str
