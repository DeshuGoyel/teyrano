"""Private onboarding applications, separate from public inventory."""
from sqlalchemy import Column, String, Integer, JSON, DateTime, ForeignKey, CheckConstraint
from app.core.database import Base
from app.models.property import generate_uuid, utc_now

class OwnerIntake(Base):
    __tablename__ = 'owner_intakes'
    __table_args__ = (CheckConstraint("status in ('draft','submitted','changes_requested','approved','rejected')", name='ck_owner_intake_status'),)
    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    details = Column(JSON, nullable=False)
    files = Column(JSON, nullable=False, default=list)
    status = Column(String(24), nullable=False, default='draft')
    version = Column(Integer, nullable=False, default=1)
    rights_asserted_at = Column(DateTime(timezone=True), nullable=True)
    review_note = Column(String(2000), nullable=True)
    reviewed_by = Column(String(36), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utc_now)
