from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict


class SignerItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    execution_id: str
    role: str
    user_id: Optional[str] = None
    signer_name: str
    signer_email: str
    status: str
    signing_method: Optional[str] = None
    signature_ref: Optional[str] = None
    signed_at: Optional[datetime] = None


class SignerCreateItem(BaseModel):
    role: str = Field(..., description="Party role: buyer, seller, escrow_agent, or conveyancer")
    user_id: Optional[str] = None
    signer_name: str = Field(..., min_length=2, max_length=255)
    signer_email: str = Field(..., min_length=5, max_length=255)


class InitiateExecutionRequest(BaseModel):
    deed_title: str = Field(default="Contract of Sale & Conveyance Agreement", min_length=3, max_length=255)
    signers: Optional[List[SignerCreateItem]] = None


class SignDeedRequest(BaseModel):
    signing_method: str = Field(default="uae_pass", description="Signing provider: docusign_ref, uae_pass, aadhaar_esign, digital_token")
    signature_ref: Optional[str] = Field(None, max_length=255, description="Provider signature reference or verification hash")


class VerifyEStampRequest(BaseModel):
    e_stamp_certificate_no: str = Field(..., min_length=3, max_length=100)
    stamp_duty_amount: float = Field(..., gt=0)
    currency: str = Field(default="INR", max_length=10)
    e_stamp_challan_ref: Optional[str] = Field(None, max_length=100)


class NotaryAttestRequest(BaseModel):
    notary_session_id: str = Field(..., min_length=3, max_length=100)
    notary_name: str = Field(..., min_length=2, max_length=255)
    notary_license_no: str = Field(..., min_length=2, max_length=100)
    notary_status: str = Field(default="attested", description="scheduled, identity_verified, or attested")


class ClosingExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    deed_title: str
    status: str
    envelope_id: Optional[str] = None

    e_stamp_certificate_no: Optional[str] = None
    stamp_duty_amount: Optional[float] = None
    currency: str
    e_stamp_verified_at: Optional[datetime] = None
    e_stamp_challan_ref: Optional[str] = None

    notary_session_id: Optional[str] = None
    notary_name: Optional[str] = None
    notary_license_no: Optional[str] = None
    notary_status: str
    notary_attested_at: Optional[datetime] = None

    execution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    signers: List[SignerItem] = []
    disclaimer: str = (
        "Teyrano records digital execution certificates, statutory e-stamp tokens, and licensed notary "
        "references. Title transfer is legally effective upon registration with the statutory land registry."
    )
