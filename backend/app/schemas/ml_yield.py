from typing import Optional, Literal
from pydantic import BaseModel, Field


CorridorType = Literal[
    "dubai_downtown",
    "dubai_marina",
    "mumbai_bkc",
    "bengaluru_whitefield",
]


class YieldPredictionRequest(BaseModel):
    corridor: CorridorType = "dubai_downtown"
    area_sqft: float = Field(..., gt=50.0, description="Gross area in square feet")
    bedrooms: int = Field(1, ge=0, le=10)
    bathrooms: float = Field(1.0, ge=1.0, le=10.0)
    property_age: float = Field(0.0, ge=0.0, le=100.0, description="Building age in years")
    dist_to_metro_km: float = Field(0.5, ge=0.0, le=50.0, description="Distance to nearest rapid transit station in km")
    floor_level: int = Field(1, ge=0, le=120)
    annual_service_charge_usd_per_sqft: Optional[float] = Field(None, ge=0.0, description="Optional custom HOA/service charge per sqft")


class YieldPredictionResponse(BaseModel):
    corridor: str
    area_sqft: float
    gross_yield_mid_pct: float
    gross_yield_low_pct: float
    gross_yield_high_pct: float
    projected_3yr_cagr_pct: float
    estimated_service_charge_usd_sqft: float
    net_yield_cap_rate_pct: float
    confidence_interval: str
    model_version: str
    statutory_disclaimer: str
