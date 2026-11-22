import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Integer, DateTime, ForeignKey, func
from ..core.database import Base


class GoldenVisaQualificationRecord(Base):
    __tablename__ = "golden_visa_qualifications"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    property_id = Column(String(64), nullable=False, index=True)
    buyer_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    jurisdiction = Column(String(32), nullable=False, default="uae_golden_visa")  # uae_golden_visa, portugal_d2, spain_golden_visa, greece_golden_visa
    qualifying_threshold_usd = Column(Float, nullable=False, default=545000.0)  # AED 2,000,000 equivalent
    property_equity_value_usd = Column(Float, nullable=False, default=600000.0)
    mortgage_encumbrance_usd = Column(Float, nullable=False, default=0.0)
    unencumbered_equity_ratio = Column(Float, nullable=False, default=100.0)  # percentage

    fema_compliance_status = Column(String(32), nullable=False, default="compliant")  # compliant, non_applicable, review_needed
    qualification_status = Column(String(32), nullable=False, default="eligible")  # eligible, documentation_pending, submitted_to_authority, visa_granted, ineligible
    family_dependents_included = Column(Integer, nullable=False, default=2)
    authority_reference_number = Column(String(64), nullable=False, default="")
    notes = Column(String(255), nullable=False, default="")

    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
