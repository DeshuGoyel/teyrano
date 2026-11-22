"""AI-Assisted Title Encumbrance Anomaly Detector & OCR Clause Scanner (Slice S57).

Scans 13-year Sub-Registrar Encumbrance Certificates (EC Form 15/16) and DLD Title Deeds.
Honesty doctrine: Teyrano provides algorithmic clause extraction and anomaly flagging;
it does not replace an advocate's statutory title certification or guarantee registry validity.
"""
from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Column, String, DateTime, Float, Integer, ForeignKey, Text
from app.core.database import Base


class TitleEncumbranceAnomalyReport(Base):
    """Encumbrance anomaly report analyzing property title history."""

    __tablename__ = "title_encumbrance_anomaly_reports"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id"), unique=True, nullable=False, index=True)
    property_id = Column(String(36), ForeignKey("properties.id"), nullable=False, index=True)
    document_reference = Column(String(128), nullable=False)
    ec_form_type = Column(String(64), nullable=False, default="EC_FORM_15")
    search_period_years = Column(Integer, nullable=False, default=13)
    total_entries_scanned = Column(Integer, nullable=False, default=0)
    anomalies_detected_count = Column(Integer, nullable=False, default=0)
    risk_score = Column(Float, nullable=False, default=0.0)
    status = Column(String(64), nullable=False, default="clean")  # clean, advisory_flags, critical_encumbrance
    findings_json = Column(Text, nullable=False, default="[]")
    scanned_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
