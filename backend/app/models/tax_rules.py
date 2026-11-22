"""Versioned jurisdiction tax/acquisition-charge rules (S06).

A rule is one jurisdiction's sourced statutory parameters, reviewed by an
admin and cited to a public source. Rules are never deleted: retiring one
sets ``status='retired'`` so every figure an estimate ever showed stays
traceable to the rule version that produced it. Calculations read only
``status='active'`` rows; when no rule matches, the reference packs in
``app.services.country_packs`` remain the fail-closed fallback.
"""
from datetime import date, datetime, timezone
from sqlalchemy import Boolean, CheckConstraint, Column, Date, DateTime, JSON, String, UniqueConstraint
from app.core.database import Base
from app.models.models import generate_uuid


def now():
    return datetime.now(timezone.utc)


class TaxRule(Base):
    __tablename__ = 'tax_rules'
    id = Column(String(36), primary_key=True, default=generate_uuid)
    # ISO country code (e.g. IN, AE, GB); state/emirate subdivision optional
    # (MH, DL, DUBAI, ...). A country-level rule uses state_code = NULL.
    country_code = Column(String(2), nullable=False, index=True)
    state_code = Column(String(16), nullable=True, index=True)
    # Charge parameters for country_packs.ChargePack: stamp_duty_rate,
    # registration_rate, registration_cap, gst_rate, tds_rate, tds_threshold,
    # legal_fee, society_transfer_fee, stamp_duty_bands, currency.
    charge_fields = Column(JSON, nullable=False)
    # Provenance — a rule without a citation cannot be saved.
    source_citation = Column(String(500), nullable=False)
    source_url = Column(String(500), nullable=True)
    effective_from = Column(Date, nullable=False)
    status = Column(String(20), nullable=False, default='draft', index=True)  # draft | active | retired
    created_by_user_id = Column(String(36), nullable=False, index=True)
    reviewed_by_user_id = Column(String(36), nullable=True)
    last_reviewed_on = Column(Date, nullable=True)
    local_counsel_reviewed = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=now)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=now, onupdate=now)

    __table_args__ = (
        CheckConstraint("status IN ('draft', 'active', 'retired')", name='ck_tax_rules_status'),
    )
