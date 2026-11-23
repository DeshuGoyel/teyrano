from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class SuccessionWillCreate(BaseModel):
    jurisdiction: str = Field("ae_difc", pattern="^(ae_difc|in_succession|uk_probate|sg_court)$")
    will_type: str = Field("difc_property_will", pattern="^(difc_property_will|indian_registered_will|cross_border_mirror_will)$")
    will_registration_number: Optional[str] = None
    testator_full_name: str = Field("Testator Name", min_length=2, max_length=255)
    executor_name: str = Field("Primary Nominated Executor", min_length=2, max_length=255)
    executor_contact: Optional[str] = None
    beneficiaries_summary: Optional[str] = None
    probate_registry: str = Field("DIFC Wills & Probate Registry", min_length=2, max_length=100)
    witness_count: int = Field(2, ge=2, le=4)
    notarized: bool = False
    notes: Optional[str] = None

class SuccessionWillUpdate(BaseModel):
    will_registration_number: Optional[str] = None
    executor_name: Optional[str] = Field(None, min_length=2, max_length=255)
    executor_contact: Optional[str] = None
    beneficiaries_summary: Optional[str] = None
    witness_count: Optional[int] = Field(None, ge=2, le=4)
    notarized: Optional[bool] = None
    status: Optional[str] = Field(None, pattern="^(drafting|registered|probate_filed|executed)$")
    notes: Optional[str] = None

class SuccessionWillResponse(BaseModel):
    id: str
    deal_room_id: str
    testator_user_id: Optional[str]
    jurisdiction: str
    will_type: str
    will_registration_number: Optional[str]
    testator_full_name: str
    executor_name: str
    executor_contact: Optional[str]
    beneficiaries_summary: Optional[str]
    probate_registry: str
    witness_count: int
    notarized: bool
    status: str
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
