"""Schemas for AI-Assisted Title Encumbrance Anomaly Detector (Slice S57)."""
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field

STATUTORY_TITLE_ANOMALY_DISCLAIMER = (
    "Teyrano provides algorithmic OCR clause extraction and encumbrance anomaly detection for convenience. "
    "This automated screening does not constitute legal title clearance, encumbrance guarantee, or statutory "
    "advocate search report. Formal title confirmation requires verification with the local Sub-Registrar or Land Department."
)


class TitleAnomalyFinding(BaseModel):
    entry_number: int
    entry_date: str
    document_ref: str
    nature_of_encumbrance: str  # Mortgage, Court Attachment, Sale Agreement, Lease Lien
    claimant_or_lender: str
    amount_inr: Optional[float] = None
    satisfaction_status: str  # Satisfied / Discharged, Active / Unreleased, Disputed
    severity: str  # low, medium, high, critical
    clause_snippet: str


class TitleEncumbranceReportResponse(BaseModel):
    id: str
    deal_room_id: str
    property_id: str
    document_reference: str
    ec_form_type: str
    search_period_years: int
    total_entries_scanned: int
    anomalies_detected_count: int
    risk_score: float
    status: str
    findings: List[TitleAnomalyFinding] = []
    scanned_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    statutory_disclaimer: str = Field(default=STATUTORY_TITLE_ANOMALY_DISCLAIMER)

    model_config = ConfigDict(from_attributes=True)


class TriggerTitleAnomalyScanRequest(BaseModel):
    document_reference: Optional[str] = "EC-FORM15-KA-BLR-2026-99120"
    ec_form_type: Optional[str] = "EC_FORM_15"
    search_period_years: Optional[int] = 13
    notes: Optional[str] = None
