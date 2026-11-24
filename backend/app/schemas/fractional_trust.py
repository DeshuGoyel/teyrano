from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class FractionalTrustCreate(BaseModel):
    spv_name: Optional[str] = "Teyrano DIFC SPV Ltd"
    jurisdiction: Optional[str] = "ae_difc"
    trustee_name: Optional[str] = "Apex Fund & Corporate Services Ltd"
    total_fractions: Optional[int] = Field(default=100, ge=1)
    fraction_price_usd: Optional[float] = Field(default=6000.0, ge=0)
    investor_fraction_count: Optional[int] = Field(default=15, ge=0)
    investor_equity_share_pct: Optional[float] = Field(default=15.0, ge=0)
    trust_deed_reference: Optional[str] = None
    spv_registration_number: Optional[str] = None
    trust_deed_sealed: Optional[bool] = False
    status: Optional[str] = "structuring"
    notes: Optional[str] = None

class FractionalTrustUpdate(BaseModel):
    spv_name: Optional[str] = None
    jurisdiction: Optional[str] = None
    trustee_name: Optional[str] = None
    total_fractions: Optional[int] = Field(default=None, ge=1)
    fraction_price_usd: Optional[float] = Field(default=None, ge=0)
    investor_fraction_count: Optional[int] = Field(default=None, ge=0)
    investor_equity_share_pct: Optional[float] = Field(default=None, ge=0)
    trust_deed_reference: Optional[str] = None
    spv_registration_number: Optional[str] = None
    trust_deed_sealed: Optional[bool] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class FractionalTrustResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    applicant_user_id: Optional[str] = None
    spv_name: str
    jurisdiction: str
    trustee_name: str
    total_fractions: int
    fraction_price_usd: float
    investor_fraction_count: int
    investor_equity_share_pct: float
    trust_deed_reference: Optional[str] = None
    spv_registration_number: Optional[str] = None
    trust_deed_sealed: bool
    status: str
    notes: Optional[str] = None
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime
