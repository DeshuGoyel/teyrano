from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field, ConfigDict


ResaleNocStatus = Literal[
    "application_submitted",
    "charges_pending",
    "noc_issued",
    "expired",
    "transferred",
]


class ResaleNocCreate(BaseModel):
    developer_name: str = Field(..., max_length=100)
    developer_project_name: str = Field(..., max_length=150)
    title_deed_number: str = Field(..., max_length=100)
    noc_application_number: Optional[str] = Field(None, max_length=100)
    outstanding_service_charges_usd: float = Field(0.0, ge=0.0)
    service_charge_cleared: bool = False
    noc_fee_usd: float = Field(1500.0, ge=0.0)
    noc_issue_date: Optional[str] = Field(None, max_length=50)
    noc_expiry_date: Optional[str] = Field(None, max_length=50)
    transfer_trustee_office: Optional[str] = Field(None, max_length=150)
    transfer_appointment_date: Optional[str] = Field(None, max_length=50)
    status: ResaleNocStatus = "application_submitted"
    notes: Optional[str] = None


class ResaleNocUpdate(BaseModel):
    noc_application_number: Optional[str] = Field(None, max_length=100)
    outstanding_service_charges_usd: Optional[float] = Field(None, ge=0.0)
    service_charge_cleared: Optional[bool] = None
    noc_fee_usd: Optional[float] = Field(None, ge=0.0)
    noc_issue_date: Optional[str] = Field(None, max_length=50)
    noc_expiry_date: Optional[str] = Field(None, max_length=50)
    transfer_trustee_office: Optional[str] = Field(None, max_length=150)
    transfer_appointment_date: Optional[str] = Field(None, max_length=50)
    status: Optional[ResaleNocStatus] = None
    notes: Optional[str] = None


class ResaleNocResponse(BaseModel):
    id: str
    deal_room_id: str
    seller_user_id: Optional[str]
    developer_name: str
    developer_project_name: str
    title_deed_number: str
    noc_application_number: Optional[str]
    outstanding_service_charges_usd: float
    service_charge_cleared: bool
    noc_fee_usd: float
    noc_issue_date: Optional[str]
    noc_expiry_date: Optional[str]
    transfer_trustee_office: Optional[str]
    transfer_appointment_date: Optional[str]
    status: ResaleNocStatus
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
