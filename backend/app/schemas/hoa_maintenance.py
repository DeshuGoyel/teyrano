from typing import Optional
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class RecalculateHOAChargesRequest(BaseModel):
    community_name: Optional[str] = None
    management_company: Optional[str] = None
    regulatory_authority: str = Field(default="mollak_rera", description="mollak_rera, rera_india, oa_management")
    annual_service_charge_sqft: float = Field(default=18.5, ge=0.5)
    total_area_sqft: float = Field(default=1250.0, ge=50.0)
    currency: str = Field(default="AED", description="AED, INR, USD, EUR")
    payment_frequency: str = Field(default="quarterly", description="quarterly, semi_annual, annual")
    escrow_autopay_authorized: bool = Field(default=True)


class UpdateHOAClearanceStatusRequest(BaseModel):
    clearance_status: str = Field(..., description="no_dues_cleared, payment_pending, overdue, disputed")
    last_cleared_invoice_date: Optional[str] = None
    next_due_date: Optional[str] = None
    escrow_autopay_authorized: Optional[bool] = None
    notes: Optional[str] = None


class CommunityHOAMaintenanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    property_id: str
    community_name: str
    management_company: str
    regulatory_authority: str
    annual_service_charge_sqft: float
    total_area_sqft: float
    currency: str
    general_fund_amount: float
    sinking_reserve_fund_amount: float
    total_annual_charge: float
    payment_frequency: str
    last_cleared_invoice_date: Optional[str] = None
    next_due_date: Optional[str] = None
    clearance_status: str
    escrow_autopay_authorized: bool
    notes: str
    disclaimer: str = (
        "Community service charges calculated per registered authority audit tables (e.g. Mollak / RERA). "
        "Teyrano is a technology platform and NEVER holds customer funds; all payments disburse directly through licensed banking / escrow channels."
    )
    created_at: datetime
    updated_at: datetime
