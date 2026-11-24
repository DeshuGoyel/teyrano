from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field, ConfigDict


LeaseholdConversionStatus = Literal[
    "draft",
    "authority_submitted",
    "premium_calculated",
    "surcharge_paid",
    "freehold_issued",
    "rejected",
]


class LeaseholdConversionCreate(BaseModel):
    jurisdiction: str = Field("dubai_dld", max_length=50)
    current_tenure: str = Field("leasehold_99yr", max_length=50)
    target_tenure: str = Field("absolute_freehold", max_length=50)
    conversion_authority: str = Field("Dubai Land Department", max_length=100)
    application_reference: Optional[str] = Field(None, max_length=100)
    land_premium_fee_usd: float = Field(0.0, ge=0.0)
    statutory_surcharge_pct: float = Field(1.0, ge=0.0)
    title_deed_number: Optional[str] = Field(None, max_length=100)
    freehold_deed_issued: bool = False
    status: LeaseholdConversionStatus = "draft"
    notes: Optional[str] = None


class LeaseholdConversionUpdate(BaseModel):
    jurisdiction: Optional[str] = Field(None, max_length=50)
    current_tenure: Optional[str] = Field(None, max_length=50)
    target_tenure: Optional[str] = Field(None, max_length=50)
    conversion_authority: Optional[str] = Field(None, max_length=100)
    application_reference: Optional[str] = Field(None, max_length=100)
    land_premium_fee_usd: Optional[float] = Field(None, ge=0.0)
    statutory_surcharge_pct: Optional[float] = Field(None, ge=0.0)
    title_deed_number: Optional[str] = Field(None, max_length=100)
    freehold_deed_issued: Optional[bool] = None
    status: Optional[LeaseholdConversionStatus] = None
    notes: Optional[str] = None


class LeaseholdConversionResponse(BaseModel):
    id: str
    deal_room_id: str
    applicant_user_id: Optional[str]
    jurisdiction: str
    current_tenure: str
    target_tenure: str
    conversion_authority: str
    application_reference: Optional[str]
    land_premium_fee_usd: float
    statutory_surcharge_pct: float
    title_deed_number: Optional[str]
    freehold_deed_issued: bool
    status: str
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
