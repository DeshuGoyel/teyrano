import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Boolean, DateTime, ForeignKey, func
from ..core.database import Base


class PropertyInsurancePolicyRecord(Base):
    __tablename__ = "property_insurance_policies"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    property_id = Column(String(64), nullable=False, index=True)

    policy_type = Column(String(48), nullable=False, default="comprehensive_package")  # title_indemnity, fire_hazard, landlord_liability, comprehensive_package
    underwriter_name = Column(String(128), nullable=False, default="First American Title / AXA Gulf Partner")
    policy_number = Column(String(64), nullable=False, default="")

    coverage_amount_usd = Column(Float, nullable=False, default=500000.0)
    deductible_amount_usd = Column(Float, nullable=False, default=1500.0)
    annual_premium_usd = Column(Float, nullable=False, default=850.0)

    title_defect_indemnity_active = Column(Boolean, nullable=False, default=True)
    natural_hazard_coverage = Column(Boolean, nullable=False, default=True)
    landlord_liability_active = Column(Boolean, nullable=False, default=True)

    status = Column(String(32), nullable=False, default="quote_requested")  # quote_requested, underwriter_review, binder_issued, policy_active, lapsed
    binder_document_url = Column(String(255), nullable=False, default="")
    effective_date = Column(String(32), nullable=True)
    expiry_date = Column(String(32), nullable=True)
    notes = Column(String(255), nullable=False, default="")

    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
