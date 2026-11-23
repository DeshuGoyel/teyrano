import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, String, Text
from ..core.database import Base

class OffPlanConstructionMilestoneRecord(Base):
    __tablename__ = "offplan_construction_milestone_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)

    project_name = Column(String(255), nullable=False, default="Burj Crown Residences")
    developer_name = Column(String(255), nullable=False, default="Emaar Properties PJSC")
    rera_project_number = Column(String(100), nullable=False, default="RERA-PRJ-2026-904")
    escrow_account_number = Column(String(100), nullable=False, default="ESC-DLD-99210-441")
    escrow_bank_name = Column(String(255), nullable=False, default="Emirates NBD Escrow Trust")
    oqood_registration_number = Column(String(100), nullable=False, default="OQOOD-2026-DXB-771")

    construction_stage = Column(String(100), nullable=False, default="superstructure_structure")
    completion_percentage = Column(Float, nullable=False, default=45.0)
    inspection_authority = Column(String(100), nullable=False, default="rera_dld_audit")
    last_inspection_date = Column(String(30), nullable=True, default="2026-11-15")

    developer_disbursement_authorized = Column(Boolean, nullable=False, default=False)
    disbursement_amount_usd = Column(Float, nullable=False, default=65000.0)
    liquidated_damages_risk_flag = Column(Boolean, nullable=False, default=False)

    status = Column(String(50), nullable=False, default="on_schedule")
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        nullable=False,
        default=(
            "Construction progress and escrow disbursements reflect third-party engineering audits and statutory "
            "RERA/DLD escrow disclosures. Teyrano is a technology platform, NOT a project engineer or escrow holder. "
            "Funds are held exclusively in licensed project escrow accounts. Teyrano NEVER holds customer funds."
        ),
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
