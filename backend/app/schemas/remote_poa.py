from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field, ConfigDict


PoAScope = Literal[
    "specific_purchase",
    "deed_registration_only",
    "mortgage_execution",
    "property_management",
]

RemotePoAStatus = Literal[
    "draft",
    "video_notarization_pending",
    "notarized",
    "apostilled_mea",
    "mofa_attested",
    "revoked",
]


class RemotePoACreate(BaseModel):
    principal_name: str = Field(..., max_length=150)
    attorney_name: str = Field(..., max_length=150)
    poa_scope: PoAScope = "specific_purchase"
    notarization_jurisdiction: str = Field("uae_digital_notary", max_length=50)
    notary_public_reference: Optional[str] = Field(None, max_length=100)
    apostille_sticker_number: Optional[str] = Field(None, max_length=100)
    mofa_digital_stamp_id: Optional[str] = Field(None, max_length=100)
    video_session_scheduled: bool = False
    notarization_completed: bool = False
    status: RemotePoAStatus = "draft"
    notes: Optional[str] = None


class RemotePoAUpdate(BaseModel):
    principal_name: Optional[str] = Field(None, max_length=150)
    attorney_name: Optional[str] = Field(None, max_length=150)
    poa_scope: Optional[PoAScope] = None
    notarization_jurisdiction: Optional[str] = Field(None, max_length=50)
    notary_public_reference: Optional[str] = Field(None, max_length=100)
    apostille_sticker_number: Optional[str] = Field(None, max_length=100)
    mofa_digital_stamp_id: Optional[str] = Field(None, max_length=100)
    video_session_scheduled: Optional[bool] = None
    notarization_completed: Optional[bool] = None
    status: Optional[RemotePoAStatus] = None
    notes: Optional[str] = None


class RemotePoAResponse(BaseModel):
    id: str
    deal_room_id: str
    applicant_user_id: Optional[str]
    principal_name: str
    attorney_name: str
    poa_scope: str
    notarization_jurisdiction: str
    notary_public_reference: Optional[str]
    apostille_sticker_number: Optional[str]
    mofa_digital_stamp_id: Optional[str]
    video_session_scheduled: bool
    notarization_completed: bool
    status: str
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
