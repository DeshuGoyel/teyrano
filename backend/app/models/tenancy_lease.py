import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from ..core.database import Base

class TenancyLeaseRecord(Base):
    __tablename__ = "tenancy_lease_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    landlord_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    tenant_name = Column(String(255), nullable=False, default="Primary Tenant")
    tenant_email = Column(String(255), nullable=True)
    tenant_phone = Column(String(50), nullable=True)
    lease_start_date = Column(String(30), nullable=False, default="2027-01-01")
    lease_end_date = Column(String(30), nullable=False, default="2027-12-31")
    annual_rent_usd = Column(Float, nullable=False, default=42000.0)
    security_deposit_usd = Column(Float, nullable=False, default=4200.0)
    payment_frequency = Column(String(50), nullable=False, default="quarterly")
    ejari_certificate_number = Column(String(100), nullable=True)
    rent_collection_status = Column(String(50), nullable=False, default="active")
    smart_cheques_count = Column(Integer, nullable=False, default=4)
    maintenance_deduction_usd = Column(Float, nullable=False, default=0.0)

    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        nullable=False,
        default=(
            "Tenancy contracts, Ejari registrations, and rent ledger records reflect lease agreement disclosures. "
            "Teyrano is a technology platform, NOT a property management firm or real estate brokerage. "
            "Rental remittances must be conducted between landlord and tenant bank accounts directly. "
            "Teyrano NEVER holds customer funds."
        ),
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
