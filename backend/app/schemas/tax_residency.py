from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class TaxResidencyCreate(BaseModel):
    fiscal_year: str = Field("2026-2027", min_length=4, max_length=20)
    origin_country: str = Field("IN", min_length=2, max_length=10)
    target_tax_country: str = Field("AE", min_length=2, max_length=10)
    trc_certificate_number: Optional[str] = None
    form_10f_filing_number: Optional[str] = None
    form_10f_status: str = Field("verified", pattern="^(pending|filed|verified)$")
    uae_fta_approval_number: Optional[str] = None
    dtaa_treaty_article: str = Field("Article 13 - Capital Gains & Immovable Property", min_length=3, max_length=100)
    statutory_withholding_rate_pct: float = Field(20.0, ge=0.0, le=100.0)
    dtaa_relief_rate_pct: float = Field(0.0, ge=0.0, le=100.0)
    net_tax_saved_usd: float = Field(30000.0, ge=0.0)
    notes: Optional[str] = None

class TaxResidencyUpdate(BaseModel):
    trc_certificate_number: Optional[str] = None
    form_10f_filing_number: Optional[str] = None
    form_10f_status: Optional[str] = Field(None, pattern="^(pending|filed|verified)$")
    uae_fta_approval_number: Optional[str] = None
    dtaa_treaty_article: Optional[str] = None
    statutory_withholding_rate_pct: Optional[float] = Field(None, ge=0.0, le=100.0)
    dtaa_relief_rate_pct: Optional[float] = Field(None, ge=0.0, le=100.0)
    net_tax_saved_usd: Optional[float] = Field(None, ge=0.0)
    status: Optional[str] = Field(None, pattern="^(drafting|submitted|approved|expired)$")
    notes: Optional[str] = None

class TaxResidencyResponse(BaseModel):
    id: str
    deal_room_id: str
    applicant_user_id: Optional[str]
    fiscal_year: str
    origin_country: str
    target_tax_country: str
    trc_certificate_number: Optional[str]
    form_10f_filing_number: Optional[str]
    form_10f_status: str
    uae_fta_approval_number: Optional[str]
    dtaa_treaty_article: str
    statutory_withholding_rate_pct: float
    dtaa_relief_rate_pct: float
    net_tax_saved_usd: float
    status: str
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
