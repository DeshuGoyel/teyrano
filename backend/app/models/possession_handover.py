import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text, JSON
from sqlalchemy.orm import relationship

from app.core.database import Base


class PossessionHandover(Base):
    __tablename__ = "possession_handovers"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    deal_room_id = Column(String(36), ForeignKey("deal_rooms.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)

    status = Column(String(50), nullable=False, default="scheduled")
    scheduled_date = Column(DateTime, nullable=True)
    possession_type = Column(String(50), nullable=False, default="vacant_possession")

    # Utility transition records
    electricity_meter_reading = Column(String(100), nullable=True)
    water_meter_reading = Column(String(100), nullable=True)
    gas_meter_reading = Column(String(100), nullable=True)
    utility_noc_status = Column(String(50), nullable=False, default="pending")
    utility_noc_ref = Column(String(100), nullable=True)
    utility_cleared_at = Column(DateTime, nullable=True)

    # Key handover acknowledgments
    keys_released_by_seller = Column(Boolean, nullable=False, default=False)
    keys_released_at = Column(DateTime, nullable=True)
    keys_acknowledged_by_buyer = Column(Boolean, nullable=False, default=False)
    keys_acknowledged_at = Column(DateTime, nullable=True)
    handover_token = Column(String(100), nullable=True)

    # Inspection & snags
    snag_count = Column(Integer, nullable=False, default=0)
    snags_resolved_count = Column(Integer, nullable=False, default=0)
    inspection_notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    snags = relationship("PossessionSnagItem", back_populates="handover", cascade="all, delete-orphan", order_by="PossessionSnagItem.created_at")


class PossessionSnagItem(Base):
    __tablename__ = "possession_snag_items"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    handover_id = Column(String(36), ForeignKey("possession_handovers.id", ondelete="CASCADE"), nullable=False, index=True)

    title = Column(String(255), nullable=False)
    area_name = Column(String(100), nullable=False, default="General")
    severity = Column(String(50), nullable=False, default="minor")
    status = Column(String(50), nullable=False, default="open")
    photo_url = Column(String(500), nullable=True)
    resolution_note = Column(Text, nullable=True)
    reported_by = Column(String(36), nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    handover = relationship("PossessionHandover", back_populates="snags")
