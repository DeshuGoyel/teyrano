import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Integer, DateTime, ForeignKey, func
from ..core.database import Base


class MortgagePreApprovalRecord(Base):
    __tablename__ = "mortgage_pre_approvals"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    buyer_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    jurisdiction = Column(String(10), nullable=False, default="in")  # "in", "ae", "us", "uk"
    employment_type = Column(String(32), nullable=False, default="expat_nri")  # "salaried", "self_employed", "expat_nri"
    annual_income_usd = Column(Float, nullable=False, default=120000.0)
    existing_emi_usd = Column(Float, nullable=False, default=1500.0)
    property_value_usd = Column(Float, nullable=False, default=500000.0)
    requested_loan_amount_usd = Column(Float, nullable=False, default=350000.0)

    max_eligible_loan_amount_usd = Column(Float, nullable=False, default=375000.0)
    indicative_ltv_pct = Column(Float, nullable=False, default=70.0)
    foir_pct = Column(Float, nullable=False, default=42.5)  # Fixed Obligation to Income Ratio
    indicative_interest_rate_pct = Column(Float, nullable=False, default=8.45)
    eligible_tenor_months = Column(Integer, nullable=False, default=240)

    pre_approval_status = Column(String(32), nullable=False, default="indicative_eligible")
    partner_bank_name = Column(String(128), nullable=False, default="Emirates NBD / ICICI NRI Home Finance")
    dossier_reference = Column(String(64), nullable=False, default="")
    notes = Column(String(255), nullable=False, default="")

    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
