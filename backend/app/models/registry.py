"""Registry price observations recorded by a workspace.

An observation is one price a workspace recorded seeing at a registry or
authoritative source for a property, with the source named. Observations are
the only input to the registry-vs-asking-price view: where none are recorded,
the UI says so instead of estimating. Teyrano never invents a registry number.
"""
from datetime import date, datetime, timezone
from sqlalchemy import CheckConstraint, Column, Date, DateTime, ForeignKey, Numeric, String
from sqlalchemy.orm import relationship
from app.core.database import Base
from app.models.models import generate_uuid


def now():
    return datetime.now(timezone.utc)


class RegistryObservation(Base):
    __tablename__ = 'registry_observations'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    property_id = Column(String(36), ForeignKey('properties.id', ondelete='CASCADE'), nullable=False, index=True)
    # Tenancy anchor: derived server-side from the caller's active workspace,
    # never from the request body.
    workspace_id = Column(String(36), ForeignKey('workspaces.id', ondelete='CASCADE'), nullable=False, index=True)
    recorded_by_user_id = Column(String(36), ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    observed_price = Column(Numeric(18, 2), nullable=False)
    currency = Column(String(10), nullable=False, default='INR')
    observed_on = Column(Date, nullable=False)
    source = Column(String(200), nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)

    property_ref = relationship('Property', viewonly=True)

    __table_args__ = (
        CheckConstraint('observed_price > 0', name='ck_registry_obs_price_positive'),
    )
