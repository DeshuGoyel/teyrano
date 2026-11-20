"""Private buyer follow-up records; never public listing attributes."""
from datetime import datetime, timezone
from sqlalchemy import CheckConstraint, Column, DateTime, ForeignKey, Integer, String, UniqueConstraint
from app.core.database import Base
from app.models.models import generate_uuid


def now():
    return datetime.now(timezone.utc)


class ViewingAgreement(Base):
    __tablename__ = 'viewing_agreements'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    listing_id = Column(String(36), ForeignKey('listings.id', ondelete='CASCADE'), nullable=False, index=True)
    buyer_id = Column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    proposed_by = Column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    proposed_at = Column(DateTime(timezone=True), nullable=False)
    status = Column(String(20), nullable=False, default='requested')
    active_slot = Column(String(8), nullable=True, default='open')
    version = Column(Integer, nullable=False, default=1)
    confirmed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=now)
    __table_args__ = (
        UniqueConstraint('listing_id', 'buyer_id', 'active_slot', name='uq_viewing_agreement_open'),
        CheckConstraint("status IN ('requested','proposed','confirmed','declined','cancelled')", name='ck_viewing_agreement_status'),
        CheckConstraint("(status IN ('requested','proposed','confirmed') AND active_slot IS NOT NULL AND active_slot = 'open') OR (status IN ('declined','cancelled') AND active_slot IS NULL)", name='ck_viewing_agreement_slot'),
        CheckConstraint('version >= 1', name='ck_viewing_agreement_version'),
    )


# Backwards-compatible alias for slice 37 imports
ViewingRequest = ViewingAgreement


class ListingIssueReport(Base):
    __tablename__ = 'listing_issue_reports'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    listing_id = Column(String(36), ForeignKey('listings.id', ondelete='CASCADE'), nullable=False, index=True)
    reporter_id = Column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    category = Column(String(24), nullable=False)
    description = Column(String(2000), nullable=False)
    status = Column(String(20), nullable=False, default='open', index=True)
    active_slot = Column(String(8), nullable=True, default='open')
    version = Column(Integer, nullable=False, default=1)
    reviewed_by = Column(String(36), ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    review_note = Column(String(1000), nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=now)
    __table_args__ = (
        UniqueConstraint('listing_id', 'reporter_id', 'category', 'active_slot', name='uq_issue_open'),
        CheckConstraint("category IN ('price','photos','availability','misleading_details','other')", name='ck_issue_category'),
        CheckConstraint("status IN ('open','reviewing','resolved','dismissed')", name='ck_issue_status'),
        CheckConstraint("(status IN ('open','reviewing') AND active_slot IS NOT NULL AND active_slot = 'open') OR (status IN ('resolved','dismissed') AND active_slot IS NULL)", name='ck_issue_slot'),
        CheckConstraint('version >= 1', name='ck_issue_version'),
    )
