from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field, ConfigDict


ProjectLiquidationStatus = Literal[
    "claim_lodged",
    "tribunal_verified",
    "dividend_approved",
    "dividend_paid",
]


class ProjectLiquidationCreate(BaseModel):
    project_name: str = Field(..., max_length=150)
    developer_name: str = Field(..., max_length=100)
    rera_project_number: str = Field(..., max_length=50)
    cancellation_order_ref: Optional[str] = Field(None, max_length=100)
    liquidation_committee: str = Field("Dubai Special Judicial Committee for Cancelled Projects", max_length=150)
    court_appointed_liquidator: Optional[str] = Field(None, max_length=150)
    total_invested_amount_usd: float = Field(0.0, ge=0.0)
    approved_claim_amount_usd: float = Field(0.0, ge=0.0)
    liquidation_dividend_pct: float = Field(0.0, ge=0.0, le=100.0)
    claim_registration_number: Optional[str] = Field(None, max_length=100)
    payout_status: ProjectLiquidationStatus = "claim_lodged"
    notes: Optional[str] = None


class ProjectLiquidationUpdate(BaseModel):
    cancellation_order_ref: Optional[str] = Field(None, max_length=100)
    court_appointed_liquidator: Optional[str] = Field(None, max_length=150)
    total_invested_amount_usd: Optional[float] = Field(None, ge=0.0)
    approved_claim_amount_usd: Optional[float] = Field(None, ge=0.0)
    liquidation_dividend_pct: Optional[float] = Field(None, ge=0.0, le=100.0)
    claim_registration_number: Optional[str] = Field(None, max_length=100)
    payout_status: Optional[ProjectLiquidationStatus] = None
    notes: Optional[str] = None


class ProjectLiquidationResponse(BaseModel):
    id: str
    deal_room_id: str
    investor_user_id: Optional[str]
    project_name: str
    developer_name: str
    rera_project_number: str
    cancellation_order_ref: Optional[str]
    liquidation_committee: str
    court_appointed_liquidator: Optional[str]
    total_invested_amount_usd: float
    approved_claim_amount_usd: float
    liquidation_dividend_pct: float
    claim_registration_number: Optional[str]
    payout_status: str
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
