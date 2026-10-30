"""Wallet credit ledger operations.

Centralizes every balance mutation so the invariant — the ``Wallet.balance``
always equals the sum of its ledger entries, and never goes negative — lives in
one place. Follows the repo convention that the *caller owns the transaction
boundary*: these helpers ``add``/``flush`` but never ``commit``, so a promotion
charge can be atomically committed together with the listing update that it
pays for (if either fails, neither persists).
"""

from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.models.wallet import Wallet, WalletTransaction, WalletTransactionKind

# Transparent pricing: one credit buys one promotion-day, regardless of the
# (ranking) bid. The bid decides *placement priority* among paid listings; the
# credit cost gates *who may boost at all*. Kept here so the rule has a single
# source of truth and is trivially auditable/testable.
PROMOTION_CREDITS_PER_DAY = 1


def promotion_cost(days: int) -> int:
    return max(1, int(days)) * PROMOTION_CREDITS_PER_DAY


class InsufficientCredits(Exception):
    """Raised when a debit would drive the balance negative. Carries enough for
    a clear 402 response without leaking other tenants' data."""

    def __init__(self, required: int, available: int):
        self.required = required
        self.available = available
        super().__init__(
            f"Insufficient credits: this action needs {required}, "
            f"wallet has {available}."
        )


async def get_or_create_wallet(db: AsyncSession, workspace_id: str) -> Wallet:
    wallet = (await db.execute(
        select(Wallet).where(Wallet.workspace_id == workspace_id)
    )).scalar_one_or_none()
    if wallet is None:
        wallet = Wallet(workspace_id=workspace_id, balance=0)
        db.add(wallet)
        await db.flush()
    return wallet


def _append_txn(
    db: AsyncSession, wallet: Wallet, kind: WalletTransactionKind,
    amount: int, reason: str, user_id: Optional[str],
    reference_type: Optional[str], reference_id: Optional[str],
    meta: Optional[dict],
) -> WalletTransaction:
    txn = WalletTransaction(
        workspace_id=wallet.workspace_id,
        wallet_id=wallet.id,
        kind=kind,
        amount=amount,
        balance_after=wallet.balance,
        reason=reason,
        reference_type=reference_type,
        reference_id=reference_id,
        created_by=user_id,
        txn_meta=meta,
    )
    db.add(txn)
    return txn


async def credit(
    db: AsyncSession, workspace_id: str, amount: int, reason: str,
    user_id: Optional[str] = None, reference_type: Optional[str] = None,
    reference_id: Optional[str] = None, meta: Optional[dict] = None,
) -> WalletTransaction:
    if amount <= 0:
        raise ValueError("credit amount must be positive")
    wallet = await get_or_create_wallet(db, workspace_id)
    wallet.balance += int(amount)
    txn = _append_txn(
        db, wallet, WalletTransactionKind.CREDIT, int(amount), reason,
        user_id, reference_type, reference_id, meta,
    )
    await db.flush()
    return txn


async def debit(
    db: AsyncSession, workspace_id: str, amount: int, reason: str,
    user_id: Optional[str] = None, reference_type: Optional[str] = None,
    reference_id: Optional[str] = None, meta: Optional[dict] = None,
) -> WalletTransaction:
    if amount <= 0:
        raise ValueError("debit amount must be positive")
    wallet = await get_or_create_wallet(db, workspace_id)
    amount = int(amount)
    if wallet.balance < amount:
        raise InsufficientCredits(required=amount, available=wallet.balance)
    wallet.balance -= amount
    txn = _append_txn(
        db, wallet, WalletTransactionKind.DEBIT, amount, reason,
        user_id, reference_type, reference_id, meta,
    )
    await db.flush()
    return txn


def serialize_transaction(txn: WalletTransaction) -> dict:
    return {
        "id": txn.id,
        "kind": txn.kind.value,
        "amount": txn.amount,
        "balance_after": txn.balance_after,
        "reason": txn.reason,
        "reference_type": txn.reference_type,
        "reference_id": txn.reference_id,
        "created_at": txn.created_at.isoformat() if txn.created_at else None,
    }
