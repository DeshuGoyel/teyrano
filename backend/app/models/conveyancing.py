"""Conveyancing and Title Search Coordination Model.

Under the Teyrano contract and honesty doctrine:
- Teyrano coordinates with licensed conveyancing/legal partners.
- Teyrano is NOT a law firm and NEVER provides direct legal guarantees.
- Every conveyance request records the property, the requested scope,
  the licensed partner, the price quote, and the audit trail.
"""

from datetime import datetime, timezone
import uuid

from sqlalchemy import Column, String, Text, Float, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship

from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class ConveyanceRequest(Base):
    __tablename__ = "conveyance_requests"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(
        String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True
    )
    property_id = Column(
        String(36), ForeignKey("properties.id", ondelete="CASCADE"), nullable=False, index=True
    )
    deal_room_id = Column(
        String(36), ForeignKey("deal_rooms.id", ondelete="SET NULL"), nullable=True, index=True
    )
    requested_by = Column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )

    # Service types: title_search | encumbrance_certificate | sale_agreement_drafting | full_conveyance_pack
    service_type = Column(String(50), nullable=False, default="title_search")
    urgency = Column(String(20), nullable=False, default="standard")  # standard | priority

    # Status: requested | dispatched_to_partner | in_progress | report_uploaded | completed | cancelled
    status = Column(String(30), nullable=False, default="requested")

    partner_name = Column(String(255), nullable=False, default="Teyrano Licensed Conveyancing Desk")
    partner_reference = Column(String(100), nullable=True)

    fee_amount = Column(Float, nullable=False, default=9500.0)
    currency = Column(String(10), nullable=False, default="INR")

    notes = Column(Text, nullable=True)
    report_file_url = Column(Text, nullable=True)
    report_summary = Column(Text, nullable=True)

    disclaimer = Column(
        Text,
        nullable=False,
        default=(
            "Teyrano coordinates with licensed conveyancers. Teyrano does not provide direct legal advice or guarantee clean title."
        ),
    )

    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    # Relationships
    workspace = relationship("Workspace", foreign_keys=[workspace_id])
    property = relationship("Property", foreign_keys=[property_id])
    deal_room = relationship("DealRoom", foreign_keys=[deal_room_id])
    requester = relationship("User", foreign_keys=[requested_by])
