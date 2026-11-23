"""Schemas for Automated Digital PoA Video KYC & Notary Timestamping (Slice S55)."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

STATUTORY_POA_KYC_DISCLAIMER = (
    "Teyrano records cryptographic identity verification artifacts, liveliness confidence scores, "
    "and audit trails. Official statutory Special Power of Attorney notarization and consular attestation "
    "remain vested with accredited notary publics or embassy diplomatic consulates in the governing jurisdiction."
)


class PoAVideoKYCResponse(BaseModel):
    id: str
    attestation_workflow_id: str
    deal_room_id: Optional[str] = None
    user_id: str
    status: str
    session_reference: str
    liveliness_score: float
    id_face_match_confidence: float
    geo_hash: str
    video_checksum_sha256: str
    notary_accreditation_number: Optional[str] = None
    notary_timestamp: Optional[datetime] = None
    statutory_seal: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    statutory_disclaimer: str = Field(default=STATUTORY_POA_KYC_DISCLAIMER)

    model_config = ConfigDict(from_attributes=True)


class PoAVideoKYCSubmitRequest(BaseModel):
    geo_hash: Optional[str] = "25.2048N_55.2708E"
    video_checksum_sha256: Optional[str] = None
    notes: Optional[str] = None


class PoANotaryTimestampRequest(BaseModel):
    notary_accreditation_number: str
    notes: Optional[str] = None
