import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, Float, ForeignKey, String, Text
from sqlalchemy.orm import relationship

from app.core.database import Base


class RentalAssetRecord(Base):
    __tablename__ = "rental_asset_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(
        String(36),
        ForeignKey("deal_rooms.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    property_id = Column(
        String(36),
        ForeignKey("properties.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    owner_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    lease_status = Column(String(50), nullable=False, default="vacant")
    tenant_name = Column(String(255), nullable=True)
    tenant_email = Column(String(255), nullable=True)
    lease_start_date = Column(DateTime, nullable=True)
    lease_end_date = Column(DateTime, nullable=True)
    annual_rent = Column(Float, nullable=False, default=0.0)
    currency = Column(String(10), nullable=False, default="AED")
    security_deposit_amount = Column(Float, nullable=False, default=0.0)
    security_deposit_status = Column(String(50), nullable=False, default="held_in_escrow")
    registration_authority_ref = Column(String(100), nullable=True)

    # Operating expenses & tax deductions
    annual_hoa_maintenance = Column(Float, nullable=False, default=0.0)
    annual_property_insurance = Column(Float, nullable=False, default=0.0)
    property_management_fee = Column(Float, nullable=False, default=0.0)
    withholding_tax_pct = Column(Float, nullable=False, default=0.0)

    # Computed financial yield & net cashflow
    gross_yield_pct = Column(Float, nullable=False, default=0.0)
    net_yield_pct = Column(Float, nullable=False, default=0.0)
    net_annual_income = Column(Float, nullable=False, default=0.0)

    notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
