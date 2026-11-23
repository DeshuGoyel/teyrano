import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Boolean, DateTime, ForeignKey, func
from ..core.database import Base


class CommunityHOAMaintenanceRecord(Base):
    __tablename__ = "hoa_maintenance_accounts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    property_id = Column(String(64), nullable=False, index=True)

    community_name = Column(String(128), nullable=False, default="Downtown Dubai Community / RERA Mollak")
    management_company = Column(String(128), nullable=False, default="Emaar Community Management / Approved OA")
    regulatory_authority = Column(String(48), nullable=False, default="mollak_rera")  # mollak_rera, rera_india, oa_management

    annual_service_charge_sqft = Column(Float, nullable=False, default=18.5)
    total_area_sqft = Column(Float, nullable=False, default=1250.0)
    currency = Column(String(8), nullable=False, default="AED")

    general_fund_amount = Column(Float, nullable=False, default=18500.0)
    sinking_reserve_fund_amount = Column(Float, nullable=False, default=4625.0)  # 20% sinking reserve
    total_annual_charge = Column(Float, nullable=False, default=23125.0)

    payment_frequency = Column(String(24), nullable=False, default="quarterly")  # quarterly, semi_annual, annual
    last_cleared_invoice_date = Column(String(32), nullable=True)
    next_due_date = Column(String(32), nullable=True)
    clearance_status = Column(String(32), nullable=False, default="no_dues_cleared")  # no_dues_cleared, payment_pending, overdue, disputed
    escrow_autopay_authorized = Column(Boolean, nullable=False, default=True)
    notes = Column(String(255), nullable=False, default="")

    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
