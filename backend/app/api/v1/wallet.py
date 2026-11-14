"""Wallet & promotion-credit API.

A workspace's prepaid credit balance and its transaction ledger. All endpoints
are authenticated and resolved against the caller's *active workspace* (never a
client-supplied wallet id), so one tenant can neither read nor spend another's
credits. Spending/top-up require an OWNER/EDITOR; a Viewer can only see the
balance.

Honesty note: no live PSP settlement is wired into ``/topup``. It grants credits
in an explicitly ``simulated`` mode (recorded as such on the ledger) so dev and
pilot flows exercise the real charge path without pretending a card was
captured. Real settlement is a gateway webhook concern layered on later.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.config import settings
from app.core.database import get_db
from app.core.rbac import (
    get_current_user,
    require_ws_member,
    require_ws_editor,
    log_audit_event,
)
from app.models.models import User, Membership
from app.models.wallet import WalletTransaction
from app.services import wallet as wallet_service

router = APIRouter(prefix="/wallet", tags=["Wallet & Credits"])


class TopUpRequest(BaseModel):
    credits: int = Field(..., gt=0, le=100000, description="Promotion credits to add")
    gateway: Optional[str] = Field(None, description="Informational: stripe/razorpay/manual")


@router.get("/")
async def get_wallet(
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(require_ws_member),
    db: AsyncSession = Depends(get_db),
):
    """Caller workspace's credit balance and recent ledger activity."""
    wallet = await wallet_service.get_or_create_wallet(db, membership.workspace_id)
    txns = (await db.execute(
        select(WalletTransaction)
        .where(WalletTransaction.workspace_id == membership.workspace_id)
        .order_by(WalletTransaction.created_at.desc())
        .limit(25)
    )).scalars().all()
    await db.commit()  # persist the wallet row if it was just created
    return {
        "workspace_id": membership.workspace_id,
        "balance": wallet.balance,
        "credits_unit": "promotion_credits",
        "transactions": [wallet_service.serialize_transaction(t) for t in txns],
    }


@router.post("/topup")
async def top_up_wallet(
    req: TopUpRequest,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Grant credits to the workspace wallet (simulated — no live charge)."""
    if getattr(settings, "DEMO_MODE", False) is not True:
        raise HTTPException(
            status_code=403,
            detail="Simulated wallet top-ups are available only when demo mode is enabled.",
        )
    txn = await wallet_service.credit(
        db,
        workspace_id=membership.workspace_id,
        amount=req.credits,
        reason=f"topup:{(req.gateway or 'simulated')}",
        user_id=current_user.id,
        reference_type="topup",
        meta={"mode": "simulated", "gateway": req.gateway},
    )
    await log_audit_event(
        db, current_user.id, "wallet.topup", "wallet",
        {"workspace_id": membership.workspace_id, "credits": req.credits, "balance_after": txn.balance_after},
    )
    await db.commit()
    return {
        "granted": txn.amount,
        "balance_after": txn.balance_after,
        "mode": "simulated",
        "note": "No live payment settlement is wired; credits were granted and recorded on the ledger for dev/pilot.",
    }
