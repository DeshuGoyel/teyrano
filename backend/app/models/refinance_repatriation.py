import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, String, Text
from app.core.database import Base


class RefinanceRepatriationRecord(Base):
    __tablename__ = "refinance_repatriation_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    remittance_type = Column(String(50), default="outward_repatriation", nullable=False)  # outward_repatriation, refinance_equity_release, nre_deposit_transfer
    source_country = Column(String(10), default="AE", nullable=False)
    destination_country = Column(String(10), default="IN", nullable=False)
    repatriation_amount_usd = Column(Float, default=0.0, nullable=False)

    authorized_dealer_bank = Column(String(100), nullable=False)
    rbi_lrs_clearance_ref = Column(String(100), nullable=True)
    fema_15cb_cert_number = Column(String(100), nullable=True)
    central_bank_approval_number = Column(String(100), nullable=True)
    tax_withholding_usd = Column(Float, default=0.0, nullable=False)
    funds_credited = Column(Boolean, default=False, nullable=False)

    status = Column(String(50), default="application_draft", nullable=False)  # application_draft, ca_certified, central_bank_cleared, funds_transferred
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT an authorized dealer foreign exchange bank, chartered accountant, or central bank depository. Cross-border capital repatriations, RBI LRS / FEMA 15CA/15CB filings, and UAE Central Bank outward remittance clearances are handled directly through authorized dealer category banks. Teyrano NEVER holds customer funds.",
        nullable=False
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
