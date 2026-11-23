from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class TenancyLeaseCreate(BaseModel):
    tenant_name: str = Field("Primary Tenant", min_length=2, max_length=255)
    tenant_email: Optional[str] = None
    tenant_phone: Optional[str] = None
    lease_start_date: str = Field("2027-01-01", min_length=8, max_length=30)
    lease_end_date: str = Field("2027-12-31", min_length=8, max_length=30)
    annual_rent_usd: float = Field(42000.0, ge=0.0)
    security_deposit_usd: float = Field(4200.0, ge=0.0)
    payment_frequency: str = Field("quarterly", pattern="^(monthly|quarterly|bi_annual|annual)$")
    ejari_certificate_number: Optional[str] = None
    smart_cheques_count: int = Field(4, ge=1, le=12)
    maintenance_deduction_usd: float = Field(0.0, ge=0.0)
    notes: Optional[str] = None

class TenancyLeaseUpdate(BaseModel):
    tenant_name: Optional[str] = Field(None, min_length=2, max_length=255)
    tenant_email: Optional[str] = None
    tenant_phone: Optional[str] = None
    annual_rent_usd: Optional[float] = Field(None, ge=0.0)
    security_deposit_usd: Optional[float] = Field(None, ge=0.0)
    ejari_certificate_number: Optional[str] = None
    rent_collection_status: Optional[str] = Field(None, pattern="^(active|pending_payment|overdue|terminated|dispute)$")
    maintenance_deduction_usd: Optional[float] = Field(None, ge=0.0)
    notes: Optional[str] = None

class TenancyLeaseResponse(BaseModel):
    id: str
    deal_room_id: str
    landlord_user_id: Optional[str]
    tenant_name: str
    tenant_email: Optional[str]
    tenant_phone: Optional[str]
    lease_start_date: str
    lease_end_date: str
    annual_rent_usd: float
    security_deposit_usd: float
    payment_frequency: str
    ejari_certificate_number: Optional[str]
    rent_collection_status: str
    smart_cheques_count: int
    maintenance_deduction_usd: float
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
