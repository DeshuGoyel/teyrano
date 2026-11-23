from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict


class RentalAssetUpdateRequest(BaseModel):
    lease_status: Optional[str] = Field(None, description="vacant, active_lease, renewal_pending, expired")
    tenant_name: Optional[str] = Field(None, max_length=255)
    tenant_email: Optional[str] = Field(None, max_length=255)
    lease_start_date: Optional[datetime] = None
    lease_end_date: Optional[datetime] = None
    annual_rent: Optional[float] = Field(None, ge=0.0)
    currency: Optional[str] = Field(None, max_length=10)
    security_deposit_amount: Optional[float] = Field(None, ge=0.0)
    security_deposit_status: Optional[str] = Field(None, description="held_in_escrow, direct_deposit, refunded")
    registration_authority_ref: Optional[str] = Field(None, max_length=100, description="Ejari certificate # or registered rent agreement ref")
    annual_hoa_maintenance: Optional[float] = Field(None, ge=0.0)
    annual_property_insurance: Optional[float] = Field(None, ge=0.0)
    property_management_fee: Optional[float] = Field(None, ge=0.0)
    withholding_tax_pct: Optional[float] = Field(None, ge=0.0, le=100.0, description="e.g. 31.2 for India NRI TDS Section 195")
    notes: Optional[str] = Field(None, max_length=2000)


class RentalYieldComputeRequest(BaseModel):
    annual_rent: float = Field(..., ge=0.0)
    acquisition_price: float = Field(..., gt=0.0)
    annual_hoa_maintenance: float = Field(default=0.0, ge=0.0)
    annual_property_insurance: float = Field(default=0.0, ge=0.0)
    property_management_fee: float = Field(default=0.0, ge=0.0)
    withholding_tax_pct: float = Field(default=0.0, ge=0.0, le=100.0)
    currency: str = Field(default="AED", max_length=10)


class RentalYieldComputeResponse(BaseModel):
    annual_rent: float
    acquisition_price: float
    total_operating_expenses: float
    withholding_tax_amount: float
    net_annual_income: float
    gross_yield_pct: float
    net_yield_pct: float
    currency: str
    tax_rule_notice: str
    disclaimer: str


class RentalAssetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    property_id: str
    owner_id: str
    lease_status: str
    tenant_name: Optional[str] = None
    tenant_email: Optional[str] = None
    lease_start_date: Optional[datetime] = None
    lease_end_date: Optional[datetime] = None
    annual_rent: float
    currency: str
    security_deposit_amount: float
    security_deposit_status: str
    registration_authority_ref: Optional[str] = None
    annual_hoa_maintenance: float
    annual_property_insurance: float
    property_management_fee: float
    withholding_tax_pct: float
    gross_yield_pct: float
    net_yield_pct: float
    net_annual_income: float
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    disclaimer: str = (
        "Teyrano records tenancy agreements, yield estimates, and security deposit escrow statuses "
        "as a technology platform. Teyrano does not manage properties, collect tenant rents, or hold "
        "customer funds. All statutory tax figures (such as Indian Section 195 TDS) are estimates."
    )
