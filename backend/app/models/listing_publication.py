"""Explicit, operator-reviewed permission for the consent-only public feed.

An import assertion or an ACTIVE listing alone cannot grant publication consent.
No existing create/update listing payload can write this separate review record.
"""
from datetime import datetime, timezone
from sqlalchemy import Boolean, CheckConstraint, Column, DateTime, Float, ForeignKey, String, false
from app.core.database import Base


class ListingPublication(Base):
    __tablename__ = "listing_publications"

    listing_id = Column(String(36), ForeignKey("listings.id", ondelete="CASCADE"), primary_key=True)
    consent_verified = Column(Boolean, nullable=False, default=False, server_default=false())
    source = Column(String(20), nullable=False)
    # Approved public approximations, never copied from private home coordinates.
    approx_lat = Column(Float, nullable=False)
    approx_lng = Column(Float, nullable=False)
    is_demo = Column(Boolean, nullable=False, default=False, server_default=false())
    is_available = Column(Boolean, nullable=True)
    reviewed_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    consent_reference = Column(String(500), nullable=True)
    review_reason = Column(String(500), nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=False,
                        default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        CheckConstraint("source IN ('agent-provided', 'owner-provided')", name="ck_publication_source"),
        CheckConstraint("approx_lat BETWEEN -90 AND 90", name="ck_publication_lat"),
        CheckConstraint("approx_lng BETWEEN -180 AND 180", name="ck_publication_lng"),
    )
