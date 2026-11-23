from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field, ConfigDict


PoaRevocationStatus = Literal[
    "drafting",
    "notarized",
    "registry_notified",
    "fully_cancelled",
]


class PoaRevocationCreate(BaseModel):
    attorney_name: str = Field(..., max_length=150)
    original_poa_registration_number: str = Field(..., max_length=100)
    revocation_reason: str = Field("transaction_completed", max_length=100)
    jurisdiction: str = Field("dubai_and_india", max_length=50)
    notary_revocation_ref: Optional[str] = Field(None, max_length=100)
    embassy_attestation_ref: Optional[str] = Field(None, max_length=100)
    mofa_cancellation_number: Optional[str] = Field(None, max_length=100)
    registry_notice_served: bool = False
    status: PoaRevocationStatus = "drafting"
    effective_date: Optional[str] = Field(None, max_length=50)
    notes: Optional[str] = None


class PoaRevocationUpdate(BaseModel):
    notary_revocation_ref: Optional[str] = Field(None, max_length=100)
    embassy_attestation_ref: Optional[str] = Field(None, max_length=100)
    mofa_cancellation_number: Optional[str] = Field(None, max_length=100)
    registry_notice_served: Optional[bool] = None
    status: Optional[PoaRevocationStatus] = None
    effective_date: Optional[str] = Field(None, max_length=50)
    notes: Optional[str] = None


class PoaRevocationResponse(BaseModel):
    id: str
    deal_room_id: str
    principal_user_id: Optional[str]
    attorney_name: str
    original_poa_registration_number: str
    revocation_reason: str
    jurisdiction: str
    notary_revocation_ref: Optional[str]
    embassy_attestation_ref: Optional[str]
    mofa_cancellation_number: Optional[str]
    registry_notice_served: bool
    status: PoaRevocationStatus
    effective_date: Optional[str]
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
