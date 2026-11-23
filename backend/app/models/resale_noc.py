import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, String, Text
from app.core.database import Base


class ResaleNocRecord(Base):
    __tablename__ = "resale_noc_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    seller_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    developer_name = Column(String(100), nullable=False)
    developer_project_name = Column(String(150), nullable=False)
    title_deed_number = Column(String(100), nullable=False)
    noc_application_number = Column(String(100), nullable=True)

    outstanding_service_charges_usd = Column(Float, default=0.0, nullable=False)
    service_charge_cleared = Column(Boolean, default=False, nullable=False)
    noc_fee_usd = Column(Float, default=1500.0, nullable=False)

    noc_issue_date = Column(String(50), nullable=True)
    noc_expiry_date = Column(String(50), nullable=True)
    transfer_trustee_office = Column(String(150), nullable=True)
    transfer_appointment_date = Column(String(50), nullable=True)

    status = Column(String(50), default="application_submitted", nullable=False)  # application_submitted, charges_pending, noc_issued, expired, transferred
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a master developer, property registrar, or conveyancing trustee office. Resale No Objection Certificates (NOC) must be directly applied for and issued by the licensed master developer (e.g. Emaar, Nakheel, Damac). Teyrano NEVER holds customer funds.",
        nullable=False
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
