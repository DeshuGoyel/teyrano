import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, Text
from ..core.database import Base

class CrossBorderPoARecord(Base):
    __tablename__ = "cross_border_poa_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, index=True)
    principal_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    attorney_name = Column(String(255), nullable=False, default="Nominated Conveyancing Attorney")
    attorney_id_ref = Column(String(100), nullable=False, default="ID-PENDING")
    poa_scope = Column(String(100), nullable=False, default="property_purchase")
    origin_country = Column(String(10), nullable=False, default="IN")
    target_jurisdiction = Column(String(50), nullable=False, default="dubai_dld")

    draft_document_url = Column(String(500), nullable=True)
    notary_status = Column(String(50), nullable=False, default="pending")
    apostille_ref = Column(String(100), nullable=True)
    mofa_attestation_status = Column(String(50), nullable=False, default="pending")
    mofa_attestation_number = Column(String(100), nullable=True)
    consular_stamp_verified = Column(Boolean, nullable=False, default=False)

    status = Column(String(50), nullable=False, default="drafting")
    expiry_date = Column(String(30), nullable=True)
    notes = Column(Text, nullable=True)
    statutory_disclaimer = Column(
        Text,
        nullable=False,
        default=(
            "Teyrano is a technology platform, NOT a legal notary, law firm, or embassy consular service. "
            "Power of Attorney validity requires independent notarization, Apostille / MOFA attestation, "
            "and formal acceptance by the jurisdictional land registry. Teyrano NEVER holds customer funds."
        ),
    )

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
