"""Buyer-side construction-linked payment plan milestones.

A plan is the buyer's own schedule against a listing (booking deposit, slab
milestones, possession). It is never a seller demand and never a payment
instruction: Teyrano never holds customer funds, so a milestone records what is
planned, not money moved.
"""
from datetime import datetime, timezone
from sqlalchemy import CheckConstraint, Column, DateTime, ForeignKey, Integer, Numeric, String
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.models import generate_uuid


def now():
    return datetime.now(timezone.utc)


class PaymentPlan(Base):
    __tablename__ = 'payment_plans'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    listing_id = Column(String(36), ForeignKey('listings.id', ondelete='CASCADE'), nullable=False, index=True)
    created_by_user_id = Column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    workspace_id = Column(String(36), ForeignKey('workspaces.id', ondelete='CASCADE'), nullable=False, index=True)
    total_price = Column(Numeric(18, 2), nullable=False)
    currency = Column(String(10), nullable=False, default='INR')
    status = Column(String(20), nullable=False, default='draft')
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=now)

    milestones = relationship('PaymentPlanMilestone', back_populates='plan',
                              cascade='all, delete-orphan', order_by='PaymentPlanMilestone.sequence')

    __table_args__ = (
        CheckConstraint("status IN ('draft','active','completed','cancelled')", name='ck_payment_plan_status'),
        CheckConstraint('total_price > 0', name='ck_payment_plan_price_positive'),
    )


class PaymentPlanMilestone(Base):
    __tablename__ = 'payment_plan_milestones'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    plan_id = Column(String(36), ForeignKey('payment_plans.id', ondelete='CASCADE'), nullable=False, index=True)
    sequence = Column(Integer, nullable=False)
    label = Column(String(200), nullable=False)
    percentage = Column(Numeric(5, 2), nullable=False)
    due_date = Column(DateTime(timezone=True), nullable=True)
    paid = Column(Integer, nullable=False, default=0)  # boolean as int
    paid_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)

    plan = relationship('PaymentPlan', back_populates='milestones')

    __table_args__ = (
        CheckConstraint('sequence >= 1', name='ck_payment_milestone_sequence'),
        CheckConstraint('percentage >= 0 AND percentage <= 100', name='ck_payment_milestone_pct'),
        CheckConstraint('paid IN (0, 1)', name='ck_payment_milestone_paid'),
    )
