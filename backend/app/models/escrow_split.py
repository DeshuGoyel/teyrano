"""Escrow Milestone Split and Partner Disbursals Model (Slice S54).

Records structured milestone disbursements executed via a licensed escrow partner.
Strict honesty doctrine: Teyrano NEVER touches or holds customer funds.
Escrow is handled by a licensed partner; this model records ledger status and triggers.
"""
from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Column, String, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.core.database import Base


class EscrowMilestoneSplitRecord(Base):
    """Master record for deal room multi-currency milestone disbursal schedule."""

    __tablename__ = "escrow_milestone_splits"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id"), unique=True, nullable=False, index=True)
    property_id = Column(String(36), ForeignKey("properties.id"), nullable=False, index=True)
    licensed_escrow_partner = Column(String(255), nullable=False, default="Licensed Trustee Escrow Partner")
    escrow_account_reference = Column(String(128), nullable=False)
    buyer_deposit_currency = Column(String(10), nullable=False, default="AED")
    total_deposit_amount = Column(Float, nullable=False, default=0.0)
    seller_proceeds_currency = Column(String(10), nullable=False, default="INR")
    total_seller_proceeds = Column(Float, nullable=False, default=0.0)
    tds_withholding_amount = Column(Float, nullable=False, default=0.0)
    status = Column(String(32), nullable=False, default="active")  # active, disbursing, completed, disputed
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    disbursal_items = relationship(
        "EscrowDisbursalItem",
        back_populates="split_record",
        cascade="all, delete-orphan",
        order_by="EscrowDisbursalItem.created_at",
    )


class EscrowDisbursalItem(Base):
    """Specific milestone tranche for staged release from licensed escrow."""

    __tablename__ = "escrow_disbursal_items"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid4()))
    split_record_id = Column(String(36), ForeignKey("escrow_milestone_splits.id"), nullable=False, index=True)
    milestone_code = Column(String(64), nullable=False)  # DEPOSIT_10, TITLE_CLEARANCE_40, E_STAMP_40, HANDOVER_10
    milestone_name = Column(String(255), nullable=False)
    percentage = Column(Float, nullable=False)
    amount_fc = Column(Float, nullable=False)
    amount_local = Column(Float, nullable=False)
    trigger_condition = Column(Text, nullable=False)
    status = Column(String(32), nullable=False, default="pending")  # pending, ready_for_release, released, on_hold
    partner_transaction_ref = Column(String(128), nullable=True)
    released_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    split_record = relationship("EscrowMilestoneSplitRecord", back_populates="disbursal_items")
