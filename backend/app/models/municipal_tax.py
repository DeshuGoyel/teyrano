import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Boolean, DateTime, ForeignKey, func
from ..core.database import Base


class MunicipalTaxFilingRecord(Base):
    __tablename__ = "municipal_tax_filings"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    property_id = Column(String(64), nullable=False, index=True)

    tax_authority = Column(String(64), nullable=False, default="bbmp_property_tax")  # "bbmp_property_tax", "bmc_property_tax", "dubai_municipality_housing_fee"
    assessment_year = Column(String(32), nullable=False, default="2026-2027")
    annual_tax_due = Column(Float, nullable=False, default=450.0)
    currency = Column(String(10), nullable=False, default="USD")
    challan_reference_no = Column(String(64), nullable=False, default="")

    payment_status = Column(String(32), nullable=False, default="pending")  # "pending", "assessed", "challan_generated", "paid_verified", "exempted"
    ca_form_15cb_required = Column(Boolean, nullable=False, default=True)
    ca_form_15cb_status = Column(String(32), nullable=False, default="not_started")  # "not_started", "documents_uploaded", "ca_drafted", "ca_certified", "not_applicable"
    ca_membership_no = Column(String(64), nullable=False, default="")
    dossier_url = Column(String(255), nullable=False, default="")

    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(DateTime, nullable=False, server_default=func.now(), onupdate=func.now())
