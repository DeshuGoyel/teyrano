import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, String, Text
from app.core.database import Base


class TitleInsuranceIndemnityRecord(Base):
    __tablename__ = "title_insurance_indemnity_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    applicant_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    underwriter_name = Column(String(150), default="First American Title Insurance Co.", nullable=False)
    policy_jurisdiction = Column(String(50), default="ae_difc_dld", nullable=False)
    insured_property_value_usd = Column(Float, default=850000.0, nullable=False)
    one_time_premium_usd = Column(Float, default=3400.0, nullable=False)

    survey_defect_rider_included = Column(Boolean, default=True, nullable=False)
    unknown_heir_claim_covered = Column(Boolean, default=True, nullable=False)
    policy_binder_reference = Column(String(100), nullable=True)
    commitment_schedule_b_cleared = Column(Boolean, default=False, nullable=False)
    indemnity_policy_issued = Column(Boolean, default=False, nullable=False)

    status = Column(String(50), default="underwriting_review", nullable=False)  # underwriting_review, commitment_issued, schedule_b_cleared, policy_bound
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        default="Teyrano is a technology platform, NOT a licensed title insurance underwriter, indemnity carrier, or risk actuary. Title insurance commitments, Schedule B exception clearances, and indemnity policies are underwritten and issued exclusively by licensed title insurance carriers. Teyrano NEVER holds customer funds.",
        nullable=False,
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
