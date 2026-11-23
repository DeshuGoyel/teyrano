import uuid
from datetime import datetime
from sqlalchemy import CheckConstraint, Column, Date, DateTime, ForeignKey, Numeric, String

from app.core.database import Base


class TourismPermitRecord(Base):
    """Holiday-home / short-term tourism permit tracking for a deal room's property.

    Stores only what the owner recorded plus its citation. No fee rate is
    invented by Teyrano: any stored fee amount must arrive with a
    fee_source_citation naming where it comes from.
    """

    __tablename__ = "tourism_permit_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(
        String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, unique=True, index=True
    )

    permit_number = Column(String(100), nullable=True)
    operator_name = Column(String(200), nullable=True)
    qr_code_url = Column(String(500), nullable=True)
    expiry_date = Column(Date, nullable=True)
    compliance_status = Column(
        String(30), nullable=False, default="not_started", index=True
    )  # not_started | applied | active | expired | revoked

    # Fee as recorded by the user from a cited source — never a default rate.
    tourism_fee_amount = Column(Numeric(14, 2), nullable=True)
    tourism_fee_currency = Column(String(3), nullable=True)
    fee_source_citation = Column(String(500), nullable=True)

    notes = Column(String(1000), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        CheckConstraint(
            "compliance_status IN ('not_started', 'applied', 'active', 'expired', 'revoked')",
            name="ck_tourism_permit_status",
        ),
    )
