from typing import List, Optional, Any
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class SnagItem(BaseModel):
    id: str
    category: str = Field(..., description="civil, electrical, plumbing, finishing, mep, hvac")
    title: str
    description: Optional[str] = ""
    location: str
    severity: str = Field(default="minor", description="critical, major, minor")
    status: str = Field(default="open", description="open, contractor_fixing, verified_resolved")
    photo_evidence_url: Optional[str] = None
    contractor_response: Optional[str] = None


class LogSnagsRequest(BaseModel):
    inspector_role: str = Field(default="rics_certified_partner")
    inspection_date: Optional[str] = None
    rectification_deadline: Optional[str] = None
    snags: List[SnagItem] = Field(default_factory=list)


class UpdateSnaggingStatusRequest(BaseModel):
    status: str = Field(..., description="pending_inspection, snags_logged, developer_notified, rectification_in_progress, re_inspected_passed, signoff_completed")
    contractor_signoff: Optional[bool] = None
    buyer_signoff: Optional[bool] = None


class HandoverSnaggingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    property_id: str
    inspector_role: str
    snags_total_count: int
    snags_resolved_count: int
    critical_snags_count: int
    major_snags_count: int
    minor_snags_count: int
    snags_data: List[Any]
    inspection_date: Optional[str]
    rectification_deadline: Optional[str]
    rera_defect_liability_active: bool
    status: str
    contractor_signoff: bool
    buyer_signoff: bool
    disclaimer: str = (
        "Handover inspection and snag tracking records are technology logging tools. "
        "Teyrano does not inspect buildings directly; physical audits are conducted by certified RICS/engineering partners or buyers."
    )
    created_at: datetime
    updated_at: datetime
