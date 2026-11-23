from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class OffPlanConstructionMilestoneUpdate(BaseModel):
    construction_stage: Optional[str] = Field(
        None,
        pattern="^(substructure_foundation|superstructure_structure|mep_facade|internal_finishes|handover_readiness)$",
    )
    completion_percentage: Optional[float] = Field(None, ge=0.0, le=100.0)
    inspection_authority: Optional[str] = Field(
        None,
        pattern="^(rera_dld_audit|independent_engineer|municipal_authority)$",
    )
    last_inspection_date: Optional[str] = None
    developer_disbursement_authorized: Optional[bool] = None
    disbursement_amount_usd: Optional[float] = Field(None, ge=0.0)
    liquidated_damages_risk_flag: Optional[bool] = None
    status: Optional[str] = Field(
        None,
        pattern="^(on_schedule|delayed|inspection_pending|disbursement_approved|completed)$",
    )
    notes: Optional[str] = None

class OffPlanConstructionMilestoneResponse(BaseModel):
    id: str
    deal_room_id: str
    project_name: str
    developer_name: str
    rera_project_number: str
    escrow_account_number: str
    escrow_bank_name: str
    oqood_registration_number: str
    construction_stage: str
    completion_percentage: float
    inspection_authority: str
    last_inspection_date: Optional[str]
    developer_disbursement_authorized: bool
    disbursement_amount_usd: float
    liquidated_damages_risk_flag: bool
    status: str
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
