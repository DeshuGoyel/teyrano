import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, String, Text
from app.core.database import Base


class RentalTaxRemittanceRecord(Base):
    __tablename__ = "rental_tax_remittance_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    landlord_residency = Column(String(50), default="non_resident_expat", nullable=False)  # non_resident_expat, resident_overseas
    tax_jurisdiction = Column(String(50), default="in_incometax_sec195", nullable=False)  # in_incometax_sec195, uae_corporate_tax

    gross_annual_rent_usd = Column(Float, default=36000.0, nullable=False)
    withholding_tax_rate_pct = Column(Float, default=31.2, nullable=False)
    statutory_tds_deducted_usd = Column(Float, default=11232.0, nullable=False)
    net_remittable_rent_usd = Column(Float, default=24768.0, nullable=False)

    tan_deductor_number = Column(String(100), default="DELT12345E", nullable=False)
    form_15cb_cert_number = Column(String(100), nullable=True)
    form_15ca_ack_number = Column(String(100), nullable=True)
    lower_deduction_cert_197 = Column(String(100), nullable=True)
    remittance_cleared = Column(Boolean, default=False, nullable=False)

    status = Column(String(50), default="assessment_pending", nullable=False)  # assessment_pending, tds_withheld, ca_15cb_certified, remittance_dispatched
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a chartered accountant, tax withholding agency, or banking institution. Withholding tax deductions under Section 195, lower deduction certificates (Section 197), and Form 15CA/15CB filings are certified directly by qualified tax practitioners and processed via authorized dealer category banks. Teyrano NEVER holds customer funds.",
        nullable=False,
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
