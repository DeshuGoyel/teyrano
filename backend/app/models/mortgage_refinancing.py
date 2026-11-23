import uuid
from datetime import datetime
from sqlalchemy import CheckConstraint, Column, DateTime, ForeignKey, Numeric, String

from app.core.database import Base


class MortgageRefinancingRecord(Base):
    """Cross-border refinancing / equity-release desk for one deal room.

    The equity-release figure is arithmetic over the amounts the owner enters
    (valuation x LTV - loan balance). It is an estimate, not a lender offer:
    LTV and interest rate must be cited to a lender/product when stored.
    """

    __tablename__ = "mortgage_refinancing_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(
        String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, unique=True, index=True
    )

    currency = Column(String(3), nullable=False, default="USD")
    existing_loan_balance = Column(Numeric(16, 2), nullable=True)
    current_property_valuation = Column(Numeric(16, 2), nullable=True)
    # Owner-supplied maximum LTV from a cited lender/product — no default.
    maximum_ltv_pct = Column(Numeric(5, 2), nullable=True)
    ltv_source_citation = Column(String(500), nullable=True)

    refinance_offer_bank = Column(String(200), nullable=True)
    tenor_years = Column(String(20), nullable=True)  # free-text: "15", "up to 20", …
    interest_rate_pct = Column(Numeric(5, 2), nullable=True)
    rate_source_citation = Column(String(500), nullable=True)

    refinance_status = Column(
        String(30), nullable=False, default="not_started", index=True
    )  # not_started | exploring | offer_received | in_progress | completed | abandoned

    notes = Column(String(1000), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint(
            "refinance_status IN ('not_started', 'exploring', 'offer_received', 'in_progress', 'completed', 'abandoned')",
            name="ck_mortgage_refi_status",
        ),
        CheckConstraint("maximum_ltv_pct IS NULL OR (maximum_ltv_pct >= 0 AND maximum_ltv_pct <= 100)", name="ck_mortgage_refi_ltv_range"),
    )
