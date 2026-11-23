import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Boolean, DateTime, ForeignKey, JSON, func
from ..core.database import Base


class HandoverSnaggingReport(Base):
    __tablename__ = "handover_snagging_reports"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    property_id = Column(String(64), nullable=False, index=True)

    inspector_role = Column(String(48), nullable=False, default="rics_certified_partner")  # "buyer", "rics_certified_partner", "independent_engineer"
    snags_total_count = Column(Integer, nullable=False, default=0)
    snags_resolved_count = Column(Integer, nullable=False, default=0)
    critical_snags_count = Column(Integer, nullable=False, default=0)
    major_snags_count = Column(Integer, nullable=False, default=0)
    minor_snags_count = Column(Integer, nullable=False, default=0)

    snags_data = Column(JSON, nullable=False, default=list)
    inspection_date = Column(String(32), nullable=True)
    rectification_deadline = Column(String(32), nullable=True)
    rera_defect_liability_active = Column(Boolean, nullable=False, default=True)

    status = Column(String(32), nullable=False, default="pending_inspection")  # "pending_inspection", "snags_logged", "developer_notified", "rectification_in_progress", "re_inspected_passed", "signoff_completed"
    contractor_signoff = Column(Boolean, nullable=False, default=False)
    buyer_signoff = Column(Boolean, nullable=False, default=False)

    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
