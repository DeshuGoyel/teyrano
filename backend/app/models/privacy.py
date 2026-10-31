"""Privacy lifecycle models for S21 (right to export, right to erasure).

Two records, both deliberately minimal about PII:

- ``ExportJob`` proves that a data portability request was served and says what
  was in it (section counts), while the export file itself lives on the storage
  backend and expires. The row keeps no copy of the payload.
- ``DeletionRequest`` is the grace-period record: requested, eligible, then
  completed or cancelled. It is what makes "we delete your account after a
  30-day grace period" a checkable claim instead of a sentence in a policy page.

Neither table stores secrets, document contents or ID numbers.
"""

from datetime import datetime, timezone
import enum
import uuid

from sqlalchemy import (
    JSON,
    Column,
    DateTime,
    Enum as SQLEnum,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class ExportJobStatus(str, enum.Enum):
    # The export is assembled inside the request, so a job is only ever born
    # terminal. There is no queue worker in this build, so "queued" or
    # "in_progress" would be a status the system cannot actually move through.
    COMPLETED = "completed"
    FAILED = "failed"


class DeletionRequestStatus(str, enum.Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class ExportJob(Base):
    __tablename__ = "export_jobs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    # ondelete CASCADE: an export copy of someone's data must not outlive them.
    # Erasure also deletes these rows explicitly, because SQLite does not enable
    # foreign-key enforcement by default, so the DDL clause alone is inert in dev.
    user_id = Column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    status = Column(SQLEnum(ExportJobStatus), default=ExportJobStatus.COMPLETED, nullable=False)
    filename = Column(String(255), nullable=False)
    storage_path = Column(String(500), nullable=True)
    size_bytes = Column(Integer, nullable=True)
    # Section -> row counts, e.g. {"listings": 3}. Never the rows themselves.
    sections = Column(JSON, nullable=True)
    # Why the build failed, when status is FAILED. Storage/provider errors only —
    # never request contents.
    error = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)

    user = relationship("User", foreign_keys=[user_id])


class DeletionRequest(Base):
    __tablename__ = "deletion_requests"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False, index=True,
    )
    status = Column(
        SQLEnum(DeletionRequestStatus), default=DeletionRequestStatus.PENDING, nullable=False,
    )
    requested_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    # Grace-period end. Erasure is refused before this instant, so a session
    # hijacked by someone else cannot wipe the account on the spot — the
    # requester has to come back after the window, or an operator must act.
    eligible_at = Column(DateTime(timezone=True), nullable=False)
    cancelled_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    # Counts of what was removed or withdrawn at execution. No PII.
    scope = Column(JSON, nullable=True)
    # Free-text reason the member gave (optional). Erasure nulls it — the record
    # survives as proof the right was honoured, not as a statement about the person.
    reason = Column(String(500), nullable=True)
    ip = Column(String(45), nullable=True)
    # Platform operator who executed the request on someone's behalf, if not the
    # account holder. Set NULL if that operator's own account is erased.
    executed_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    user = relationship("User", foreign_keys=[user_id])
