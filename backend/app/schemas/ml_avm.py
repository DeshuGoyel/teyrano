from pydantic import BaseModel, Field
from typing import Optional, Literal

class AVMValuationRequest(BaseModel):
    area_sqft: float = Field(..., gt=100.0, le=50000.0, description="Gross area in square feet")
    bedrooms: int = Field(default=2, ge=0, le=20, description="Number of bedrooms")
    bathrooms: int = Field(default=2, ge=1, le=20, description="Number of bathrooms")
    property_age: float = Field(default=2.0, ge=0.0, le=100.0, description="Property age in years")
    dist_to_metro_km: float = Field(default=0.8, ge=0.0, le=50.0, description="Distance to rapid transit/metro in km")
    floor_level: int = Field(default=10, ge=0, le=160, description="Floor level")
    corridor: Literal["dubai_downtown", "dubai_marina", "mumbai_bkc", "bengaluru_whitefield"] = Field(
        default="dubai_downtown", description="Target market corridor"
    )
    asking_price_usd: Optional[float] = Field(None, gt=1000.0, description="Listing asking price in USD for anomaly testing")

class AVMValuationResponse(BaseModel):
    median_valuation_usd: float = Field(..., description="Median algorithmic valuation (50th percentile)")
    lower_bound_usd: float = Field(..., description="Lower confidence limit (5th percentile)")
    upper_bound_usd: float = Field(..., description="Upper confidence limit (95th percentile)")
    confidence_interval_pct: float = Field(default=90.0, description="Prediction interval percentage")
    price_per_sqft_usd: float = Field(..., description="Estimated price per square foot")
    is_anomaly: bool = Field(default=False, description="Flagged by isolation forest as registry outlier")
    anomaly_score: float = Field(default=0.0, description="Raw isolation forest anomaly score")
    registry_price_deviation_pct: Optional[float] = Field(None, description="Percentage deviation from median registry AVM")
    anomaly_status: Literal["normal", "under_invoiced_risk", "over_priced_risk"] = Field(
        default="normal", description="Anomaly risk category"
    )
    model_version: str = Field(default="lgbm_quantile_gb_v1.0", description="Active ML model version")
    statutory_disclaimer: str = Field(
        default="Teyrano Automated Valuation Models (AVM) provide indicative price distributions based on historical public registry records. Teyrano is a technology platform, NOT a licensed real estate appraiser or surveyor. Valuations do not constitute a formal appraisal or mortgage commitment.",
        description="Statutory honesty doctrine disclosure"
    )

class AVMAnomalyDetectionRequest(BaseModel):
    area_sqft: float = Field(..., gt=100.0)
    bedrooms: int = Field(default=2, ge=0)
    bathrooms: int = Field(default=2, ge=1)
    property_age: float = Field(default=2.0, ge=0.0)
    dist_to_metro_km: float = Field(default=0.8, ge=0.0)
    floor_level: int = Field(default=10, ge=0)
    corridor: Literal["dubai_downtown", "dubai_marina", "mumbai_bkc", "bengaluru_whitefield"] = Field(default="dubai_downtown")
    asking_price_usd: float = Field(..., gt=1000.0)

class AVMAnomalyDetectionResponse(BaseModel):
    is_anomaly: bool
    anomaly_score: float
    registry_price_deviation_pct: float
    anomaly_status: Literal["normal", "under_invoiced_risk", "over_priced_risk"]
    median_benchmark_usd: float
    statutory_disclaimer: str
