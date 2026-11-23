import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, Float, ForeignKey, String, Text
from ..core.database import Base

class SellerRepatriationClearanceRecord(Base):
    __tablename__ = "seller_repatriation_clearance_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    seller_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    gross_sale_proceeds_usd = Column(Float, nullable=False, default=750000.0)
    original_purchase_cost_usd = Column(Float, nullable=False, default=500000.0)
    indexed_cost_of_acquisition_usd = Column(Float, nullable=False, default=550000.0)
    capital_gains_usd = Column(Float, nullable=False, default=200000.0)
    withholding_tax_tds_usd = Column(Float, nullable=False, default=40000.0)
    dtaa_tax_rate_percent = Column(Float, nullable=False, default=20.0)

    form_15ca_acknowledgment_number = Column(String(100), nullable=True)
    form_15cb_udin_number = Column(String(100), nullable=True)
    chartered_accountant_name = Column(String(255), nullable=True, default="Deloitte & Touche / Ernst Partner")
    net_repatriable_amount_usd = Column(Float, nullable=False, default=710000.0)
    destination_bank_country = Column(String(10), nullable=False, default="AE")

    clearance_status = Column(String(50), nullable=False, default="assessment_pending")
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        nullable=False,
        default=(
            "Cross-border capital gains calculations and 15CA/CB repatriation certificates represent estimates for "
            "repatriation clearance. Teyrano is a technology platform, NOT a chartered accountancy firm or tax authority. "
            "Remittances must be processed directly through authorized AD Category-I dealer banks. Teyrano NEVER holds customer funds."
        ),
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
