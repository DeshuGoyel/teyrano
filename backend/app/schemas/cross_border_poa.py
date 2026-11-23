from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class CrossBorderPoACreate(BaseModel):
    attorney_name: str = Field("Nominated Conveyancing Attorney", min_length=2, max_length=255)
    attorney_id_ref: str = Field("ID-PENDING", min_length=2, max_length=100)
    poa_scope: str = Field("property_purchase", pattern="^(property_purchase|property_sale|representation_full)$")
    origin_country: str = Field("IN", min_length=2, max_length=10)
    target_jurisdiction: str = Field("dubai_dld", min_length=2, max_length=50)
    draft_document_url: Optional[str] = None
    notes: Optional[str] = None

class CrossBorderPoAUpdate(BaseModel):
    attorney_name: Optional[str] = Field(None, min_length=2, max_length=255)
    attorney_id_ref: Optional[str] = Field(None, min_length=2, max_length=100)
    poa_scope: Optional[str] = Field(None, pattern="^(property_purchase|property_sale|representation_full)$")
    draft_document_url: Optional[str] = None
    notary_status: Optional[str] = Field(None, pattern="^(pending|notarized|rejected)$")
    apostille_ref: Optional[str] = None
    mofa_attestation_status: Optional[str] = Field(None, pattern="^(pending|submitted|attested|waived_apostille)$")
    mofa_attestation_number: Optional[str] = None
    consular_stamp_verified: Optional[bool] = None
    status: Optional[str] = Field(None, pattern="^(drafting|notarized|attestation_in_progress|fully_attested|rejected)$")
    expiry_date: Optional[str] = None
    notes: Optional[str] = None

class CrossBorderPoAResponse(BaseModel):
    id: str
    deal_room_id: str
    principal_user_id: Optional[str]
    attorney_name: str
    attorney_id_ref: str
    poa_scope: str
    origin_country: str
    target_jurisdiction: str
    draft_document_url: Optional[str]
    notary_status: str
    apostille_ref: Optional[str]
    mofa_attestation_status: str
    mofa_attestation_number: Optional[str]
    consular_stamp_verified: bool
    status: str
    expiry_date: Optional[str]
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
