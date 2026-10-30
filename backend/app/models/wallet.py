"""Prepaid promotion-credit wallet and its append-only transaction ledger.

The platform is non-custodial — it never holds a buyer's or seller's cash (see
the escrow model). Monetization therefore runs on an internal, **integer credit
balance**: a workspace tops up credits, and paid promotion *consumes* them. A
credit is a neutral unit, not a currency we custody, so no FX/settlement risk
rides on the balance itself.

Every balance change is materialized both on the ``Wallet`` row (denormalized
``balance`` for cheap reads) and as an immutable ``WalletTransaction`` line, so
the ledger is auditable and the running total can always be reconstructed from
the entries. This is a money-adjacent surface, so authorization is strict:
top-up and spend require an OWNER/EDITOR of the active workspace, and a wallet
is keyed by workspace (never by a client-supplied id) to keep tenants isolated.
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
)
from sqlalchemy.orm import relationship

from app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class WalletTransactionKind(str, enum.Enum):
    # Increases the balance: purchased/redeemed credits, refunds, manual grant.
    CREDIT = "credit"
    # Decreases the balance: promotion charge, spend.
    DEBIT = "debit"


class Wallet(Base):
    __tablename__ = "wallets"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    # One wallet per workspace. Keyed by workspace (not user) so a whole team
    # spends from a single budget and cross-tenant access is structurally
    # impossible.
    workspace_id = Column(
        String(36), ForeignKey("workspaces.id", ondelete="CASCADE"),
        unique=True, nullable=False, index=True,
    )
    # Integer credit balance. Kept non-negative; a debit large enough to push it
    # below zero is rejected in the service layer (never a silent negative).
    balance = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    workspace = relationship("Workspace")
    transactions = relationship(
        "WalletTransaction", back_populates="wallet",
        cascade="all, delete-orphan", order_by="WalletTransaction.created_at.desc()",
    )


class WalletTransaction(Base):
    __tablename__ = "wallet_transactions"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    workspace_id = Column(
        String(36), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    wallet_id = Column(
        String(36), ForeignKey("wallets.id", ondelete="CASCADE"), nullable=False, index=True,
    )
    kind = Column(SQLEnum(WalletTransactionKind), nullable=False)
    # Magnitude of the change, always positive; direction is carried by ``kind``.
    amount = Column(Integer, nullable=False)
    # Balance immediately after this entry, so the running total is inspectable
    # without replaying the whole ledger.
    balance_after = Column(Integer, nullable=False)
    reason = Column(String(255), nullable=False)
    # Loose reference into the subsystem that caused the move (e.g. a listing id
    # for a promotion charge). Stored as plain strings — not FKs — so the ledger
    # never leaks or constrains existence across domains.
    reference_type = Column(String(60), nullable=True)
    reference_id = Column(String(120), nullable=True)
    # Who authorized it. Set NULL if the user is deleted, never fabricated.
    created_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    # Settlement metadata: gateway mode ("simulated"/"live"), approximate USD, etc.
    # ``metadata`` is a reserved attribute name on the declarative base, so the
    # Python attribute is ``txn_meta`` while the DB column stays ``metadata``.
    txn_meta = Column("metadata", JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    wallet = relationship("Wallet", back_populates="transactions")
    user = relationship("User", foreign_keys=[created_by])
