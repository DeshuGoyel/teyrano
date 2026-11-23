import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Integer, ForeignKey, String, Text
from ..core.database import Base

class SuccessionWillRecord(Base):
    __tablename__ = "succession_will_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    testator_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    jurisdiction = Column(String(50), nullable=False, default="ae_difc")
    will_type = Column(String(100), nullable=False, default="difc_property_will")
    will_registration_number = Column(String(100), nullable=True)
    testator_full_name = Column(String(255), nullable=False, default="Testator Name")
    executor_name = Column(String(255), nullable=False, default="Primary Nominated Executor")
    executor_contact = Column(String(255), nullable=True)
    beneficiaries_summary = Column(Text, nullable=True)
    probate_registry = Column(String(100), nullable=False, default="DIFC Wills & Probate Registry")
    witness_count = Column(Integer, nullable=False, default=2)
    notarized = Column(Boolean, nullable=False, default=False)

    status = Column(String(50), nullable=False, default="drafting")
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        nullable=False,
        default=(
            "Teyrano is a technology platform, NOT a law firm, estate planner, or probate court. "
            "Succession and will registration records are managed for cross-border transaction coordination. "
            "Formal probate recognition and property inheritance execution remain subject to official courts and land departments. "
            "Teyrano NEVER holds customer funds."
        ),
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
