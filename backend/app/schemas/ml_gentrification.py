from typing import List, Literal
from pydantic import BaseModel, Field

from app.schemas.ml_yield import CorridorType


class GentrificationForecastRequest(BaseModel):
    corridor: CorridorType = "dubai_downtown"
    dist_to_metro_km: float = Field(0.5, ge=0.0, le=50.0, description="Distance to nearest rapid transit station in km")
    upcoming_infra_score: float = Field(7.5, ge=0.0, le=10.0, description="Planned metro, airport, or SEZ catalyst score (0-10)")
    commercial_absorption_pct: float = Field(78.0, ge=0.0, le=100.0, description="District Grade-A commercial occupancy (%)")
    supply_pipeline_units: int = Field(2500, ge=0, le=100000, description="Upcoming residential units in 36-month pipeline")
    horizon_years: int = Field(5, ge=1, le=10, description="Forecast horizon in years")


class GentrificationForecastResponse(BaseModel):
    corridor: str
    horizon_years: int
    gentrification_momentum_score: float
    gentrification_phase: Literal[
        "early_accumulation",
        "infrastructure_inflection",
        "rapid_appreciation",
        "mature_core",
    ]
    projected_annual_rent_growth_pct: float
    projected_cumulative_rent_growth_pct: float
    oversupply_risk_flag: bool
    key_catalysts: List[str]
    model_version: str
    statutory_disclaimer: str
