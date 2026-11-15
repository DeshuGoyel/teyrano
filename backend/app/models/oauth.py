from datetime import datetime, timezone
import uuid

from sqlalchemy import Column, DateTime, ForeignKey, Index, String, UniqueConstraint

from app.core.database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class OAuthIdentity(Base):
    """A verified external identity, keyed by provider issuer and subject."""

    __tablename__ = "oauth_identities"
    __table_args__ = (
        UniqueConstraint("issuer", "subject", name="uq_oauth_identity_issuer_subject"),
        UniqueConstraint("issuer", "user_id", name="uq_oauth_identity_issuer_user"),
    )

    id = Column(String(36), primary_key=True, default=_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    issuer = Column(String(255), nullable=False)
    subject = Column(String(255), nullable=False)
    created_at = Column(DateTime(timezone=True), default=_utc_now, nullable=False)


class OAuthLoginTransaction(Base):
    """Single-use state/PKCE transaction and short-lived browser login grant.

    Raw state and login codes are never persisted. The PKCE verifier is held only
    long enough to complete the provider exchange, then cleared from this row.
    """

    __tablename__ = "oauth_login_transactions"
    __table_args__ = (
        Index("ix_oauth_login_transactions_expires_at", "expires_at"),
        Index("ix_oauth_login_transactions_user_id", "user_id"),
    )

    id = Column(String(36), primary_key=True, default=_uuid)
    state_hash = Column(String(64), nullable=False, unique=True)
    nonce_hash = Column(String(64), nullable=False)
    pkce_verifier = Column(String(128), nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    consumed_at = Column(DateTime(timezone=True), nullable=True)
    login_code_hash = Column(String(64), nullable=True, unique=True)
    login_code_expires_at = Column(DateTime(timezone=True), nullable=True)
    login_code_used_at = Column(DateTime(timezone=True), nullable=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=_utc_now, nullable=False)
