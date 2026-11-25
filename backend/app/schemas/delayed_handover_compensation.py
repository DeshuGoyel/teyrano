from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class DelayedHandoverCompensationCreate(BaseModel):
    contractual_completion_date: Optional[str] = "2025-12-31"
    projected_actual_handover_date: Optional[str] = "2026-11-24"
    delay_months: Optional[int] = Field(default=11, ge=0)
    statutory_penal_rate_annual_pct: Optional[float] = Field(default=9.0, ge=0, le=100)
    purchase_price_base_usd: Optional[float] = Field(default=500000.0, ge=0)
    accumulated_compensation_usd: Optional[float] = Field(default=41250.0, ge=0)
    rera_notice_reference: Optional[str] = "RERA-COMP-DXB-2026-881"
    escrow_retention_depository_bank: Optional[str] = "Mashreq Bank Escrow Div"
    developer_settlement_acknowledged: Optional[bool] = False
    compensation_disbursed_to_buyer: Optional[bool] = False
    status: Optional[str] = "claim_lodged"
    notes: Optional[str] = None


class DelayedHandoverCompensationUpdate(BaseModel):
    contractual_completion_date: Optional[str] = None
    projected_actual_handover_date: Optional[str] = None
    delay_months: Optional[int] = Field(default=None, ge=0)
    statutory_penal_rate_annual_pct: Optional[float] = Field(default=None, ge=0, le=100)
    purchase_price_base_usd: Optional[float] = Field(default=None, ge=0)
    accumulated_compensation_usd: Optional[float] = Field(default=None, ge=0)
    rera_notice_reference: Optional[str] = None
    escrow_retention_depository_bank: Optional[str] = None
    developer_settlement_acknowledged: Optional[bool] = None
    compensation_disbursed_to_buyer: Optional[bool] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class DelayedHandoverCompensationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    applicant_user_id: Optional[str] = None
    contractual_completion_date: str
    projected_actual_handover_date: str
    delay_months: int
    statutory_penal_rate_annual_pct: float
    purchase_price_base_usd: float
    accumulated_compensation_usd: float
    rera_notice_reference: str
    escrow_retention_depository_bank: str
    developer_settlement_acknowledged: bool
    compensation_disbursed_to_buyer: bool
    status: str
    notes: Optional[str] = None
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime
