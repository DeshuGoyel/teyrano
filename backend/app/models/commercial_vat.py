import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, String, Text
from app.core.database import Base


class CommercialVatRecord(Base):
    __tablename__ = "commercial_vat_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)

    property_classification = Column(String(50), default="commercial_office", nullable=False)  # commercial_office, retail_shop, mixed_use_building, warehouse
    seller_fta_trn = Column(String(20), nullable=False)
    buyer_fta_trn = Column(String(20), nullable=True)
    taxable_consideration_usd = Column(Float, default=0.0, nullable=False)
    vat_rate_pct = Column(Float, default=5.0, nullable=False)
    statutory_vat_amount_usd = Column(Float, default=0.0, nullable=False)
    input_tax_recoverable = Column(Boolean, default=False, nullable=False)
    reverse_charge_applicable = Column(Boolean, default=False, nullable=False)
    fta_tax_invoice_number = Column(String(100), nullable=True)

    status = Column(String(50), default="assessment_pending", nullable=False)  # assessment_pending, tax_invoice_issued, rcm_declared, settled
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a registered tax agency or FTA tax agent. Commercial property VAT calculations, tax invoice issuances, and reverse charge declarations are governed by UAE Federal Decree-Law No. (8) of 2017 on Value Added Tax. Transacting parties must file formal tax declarations with the Federal Tax Authority (FTA). Teyrano NEVER holds customer funds.",
        nullable=False
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
