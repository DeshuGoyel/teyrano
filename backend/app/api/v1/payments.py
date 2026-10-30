"""Payments & Smart Escrow API — subscription checkout and non-custodial escrow.

Hardening notes (this replaces an earlier fully-open version):
- Every endpoint is authenticated. The escrow ledger was moved out of an
  unauthenticated in-memory dict (which leaked buyer PII across tenants and let
  anyone "release" any deal by sending a role string) into a persisted,
  workspace-scoped EscrowHold row.
- Escrow status reads are limited to the holding workspace's members or a
  platform admin; a stranger gets 404 (existence is not confirmed cross-tenant).
- Release / refund are authoritative financial state transitions and now require
  a platform administrator. The old body-supplied ``authorizer_role`` was never
  trustworthy and is ignored for authorization.
- The 7 registry checks start UNVERIFIED instead of being pre-set to True at
  hold creation, so we never fabricate a "guarantee" that has not been earned.
- Release is integrity-gated: a hold can only be released once the deposit is
  ``payment_verified`` and every registry condition has been flipped True through
  the admin-only ``verify-condition`` endpoint. A premature release attempt is
  rejected with 409 and the exact list of unmet prerequisites — the guarantee is
  earned by the workflow, never asserted by the actor.
"""

import hashlib
import hmac
import json
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
import httpx
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.config import settings
from app.core.database import get_db
from app.core.rbac import (
    get_current_user,
    get_active_workspace,
    require_platform_admin,
    log_audit_event,
)
from app.models.models import User, Membership
from app.models.escrow import EscrowHold, EscrowStatus, unverified_conditions

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/payments", tags=["Payments & Smart Escrow"])


# ============================================================================
# Schemas
# ============================================================================
class SubscriptionCheckoutRequest(BaseModel):
    gateway: str = Field(..., description="stripe or razorpay")
    tier: str = Field("founding50", description="founding50, pro, enterprise")
    agent_name: str
    agent_email: str
    currency: str = Field("INR", description="INR, AED, USD")
    amount: float = Field(9999.0, gt=0, description="Amount in currency units")
    success_url: Optional[str] = "http://localhost:3000/#/pro"
    cancel_url: Optional[str] = "http://localhost:3000/#/pro/plan"


class EscrowTokenHoldRequest(BaseModel):
    deal_id: str = Field(..., min_length=1, max_length=120)
    property_id: Optional[str] = None
    token_amount: float = Field(..., gt=0, description="1% refundable token deposit")
    currency: str = Field("INR", description="INR or AED")


class EscrowVerifyDepositRequest(BaseModel):
    deal_id: str
    gateway: str
    payment_id: Optional[str] = None
    order_id: Optional[str] = None
    signature: Optional[str] = None


class EscrowCreateOrderRequest(BaseModel):
    gateway: str = Field(..., description="stripe or razorpay")


class EscrowReleaseRequest(BaseModel):
    reason: str = "Sale Agreement executed and registry checks verified"


class EscrowVerifyConditionRequest(BaseModel):
    """Record the outcome of one registry/verification check against a hold.
    The key is whitelisted to the fixed set of release conditions so a caller
    cannot inject arbitrary JSON into the checklist."""
    check: str = Field(..., min_length=1, max_length=60, description="condition key")
    verified: bool = Field(True, description="pass/fail result of the check")


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
# The complete, immutable set of conditions that must all be satisfied before
# an escrow hold may be released. Derived once from the model so the checklist
# and the release gate can never drift apart.
RELEASE_CONDITION_KEYS = tuple(unverified_conditions().keys())


async def _hold_or_404(db: AsyncSession, deal_id: str) -> EscrowHold:
    hold = (await db.execute(select(EscrowHold).where(EscrowHold.deal_id == deal_id))).scalar_one_or_none()
    if not hold:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Escrow record not found")
    return hold


async def _assert_hold_access(db: AsyncSession, hold: EscrowHold, user: User):
    """Workspace members or platform admins only. A non-member gets 404 so we
    never confirm that someone else's deal has an escrow record."""
    if user.is_admin:
        return
    member = (await db.execute(
        select(Membership).where(
            Membership.workspace_id == hold.workspace_id,
            Membership.user_id == user.id,
        )
    )).scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Escrow record not found")


def _serialize(hold: EscrowHold) -> dict:
    return {
        "id": hold.id,
        "deal_id": hold.deal_id,
        "property_id": hold.property_id,
        "buyer_id": hold.buyer_id,
        "amount": hold.amount,
        "currency": hold.currency,
        "status": hold.status.value,
        "escrow_partner": hold.escrow_partner,
        "reference_id": hold.reference_id,
        "payment_verified": hold.payment_verified,
        "payment_id": hold.payment_id,
        "gateway": hold.gateway,
        "gateway_order_id": hold.gateway_order_id,
        "conditions": hold.conditions,
        "released_by": hold.released_by,
        "release_reason": hold.release_reason,
        "refund_reason": hold.refund_reason,
    }


def _release_blockers(hold: EscrowHold) -> dict:
    """Return the unmet prerequisites blocking release, or an empty dict when
    the hold is genuinely releasable. Enforces the model's promise — 'nothing is
    guaranteed until a real verification workflow flips them' — so an admin can
    never release an unpaid/unverified hold and fabricate a guarantee."""
    conditions = hold.conditions or {}
    unmet = [k for k in RELEASE_CONDITION_KEYS if not conditions.get(k)]
    blockers = {}
    if not hold.payment_verified:
        blockers["payment_verified"] = False
    if unmet:
        blockers["unmet_conditions"] = unmet
    return blockers


# ============================================================================
# 1. Founding 50 Subscription Checkout (authenticated)
# ============================================================================
@router.post("/subscribe", summary="Create Founding 50 Agent Subscription Order")
async def create_subscription(
    req: SubscriptionCheckoutRequest,
    current_user: User = Depends(get_current_user),
):
    """Initiates subscription payment via Stripe or Razorpay for Founding 50
    brokers. Requires an authenticated caller; without gateway keys configured
    it returns an explicitly ``simulated`` order so dev/pilot never pretends a
    live charge was created."""
    if req.gateway.lower() == "stripe":
        stripe_key = getattr(settings, "STRIPE_API_KEY", "")
        if not stripe_key:
            return {
                "gateway": "stripe", "mode": "simulated",
                "session_id": f"cs_test_teyrano_f50_{int(req.amount)}",
                "checkout_url": f"https://checkout.stripe.com/pay/cs_test_mock?email={req.agent_email}",
                "tier": req.tier, "amount": req.amount, "currency": req.currency, "status": "ready",
            }
        async with httpx.AsyncClient(timeout=15.0) as client:
            try:
                res = await client.post(
                    "https://api.stripe.com/v1/checkout/sessions",
                    headers={"Authorization": f"Bearer {stripe_key}"},
                    data={
                        "payment_method_types[]": "card", "mode": "subscription",
                        "customer_email": req.agent_email,
                        "line_items[0][price_data][currency]": req.currency.lower(),
                        "line_items[0][price_data][unit_amount]": int(req.amount * 100),
                        "line_items[0][price_data][recurring][interval]": "month",
                        "line_items[0][price_data][product_data][name]": f"Teyrano Founding 50 — {req.tier.upper()} Tier",
                        "success_url": req.success_url, "cancel_url": req.cancel_url,
                    },
                )
                res.raise_for_status()
                data = res.json()
                return {"gateway": "stripe", "mode": "live", "session_id": data.get("id"), "checkout_url": data.get("url"), "status": "created"}
            except Exception as e:
                logger.error(f"Stripe session creation error: {e}")
                raise HTTPException(status_code=500, detail=f"Stripe session failed: {str(e)}")

    elif req.gateway.lower() == "razorpay":
        rp_key = getattr(settings, "RAZORPAY_KEY_ID", "")
        rp_secret = getattr(settings, "RAZORPAY_KEY_SECRET", "")
        amount_paise = int(req.amount * 100)
        if not (rp_key and rp_secret):
            return {
                "gateway": "razorpay", "mode": "simulated",
                "order_id": f"order_mock_{amount_paise}", "key_id": "rzp_test_mock_key",
                "amount": amount_paise, "currency": req.currency, "tier": req.tier, "status": "ready",
            }
        async with httpx.AsyncClient(timeout=15.0) as client:
            try:
                res = await client.post(
                    "https://api.razorpay.com/v1/orders",
                    auth=(rp_key, rp_secret),
                    json={
                        "amount": amount_paise, "currency": req.currency,
                        "receipt": f"rcpt_f50_{req.agent_email[:10]}",
                        "notes": {"tier": req.tier, "agent_email": req.agent_email, "type": "founding50_subscription"},
                    },
                )
                res.raise_for_status()
                data = res.json()
                return {"gateway": "razorpay", "mode": "live", "order_id": data.get("id"), "key_id": rp_key, "amount": data.get("amount"), "currency": data.get("currency"), "status": "created"}
            except Exception as e:
                logger.error(f"Razorpay order error: {e}")
                raise HTTPException(status_code=500, detail=f"Razorpay order failed: {str(e)}")

    raise HTTPException(status_code=400, detail="Invalid gateway. Supported: stripe, razorpay")


# ============================================================================
# 2. Smart Escrow — persisted, workspace-scoped, non-custodial references
# ============================================================================
@router.post("/escrow/create-token-hold", status_code=status.HTTP_201_CREATED)
async def hold_escrow_token(
    req: EscrowTokenHoldRequest,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """Record a token-deposit hold routed through a licensed escrow partner.
    The registry checks start unverified — nothing is guaranteed until a real
    verification workflow flips them."""
    existing = (await db.execute(select(EscrowHold).where(EscrowHold.deal_id == req.deal_id))).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An escrow hold already exists for this deal")

    hold = EscrowHold(
        deal_id=req.deal_id,
        property_id=req.property_id,
        buyer_id=current_user.id,
        workspace_id=membership.workspace_id,
        amount=req.token_amount,
        currency=req.currency,
        status=EscrowStatus.LOCKED,
        reference_id=f"ESCROW-HOLD-{req.deal_id[:8].upper()}",
        conditions=unverified_conditions(),
    )
    db.add(hold)
    await db.commit()
    await db.refresh(hold)

    await log_audit_event(
        db=db, user_id=current_user.id, action="escrow.hold_created", entity="escrow_hold",
        metadata_info={"escrow_id": hold.id, "deal_id": hold.deal_id, "amount": hold.amount},
    )
    return _serialize(hold)


@router.post("/escrow/verify-deposit")
async def verify_escrow_deposit(
    req: EscrowVerifyDepositRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Verify/record the deposit for an existing hold. A Razorpay deposit is
    accepted only with a valid HMAC signature; stripe/bank deposits record the
    partner payment reference. Non-custodial: we confirm, we never move money."""
    hold = await _hold_or_404(db, req.deal_id)
    await _assert_hold_access(db, hold, current_user)

    gw = req.gateway.lower()
    if gw == "razorpay":
        rp_secret = getattr(settings, "RAZORPAY_KEY_SECRET", "")
        if not (rp_secret and req.order_id and req.signature):
            raise HTTPException(status_code=400, detail="Razorpay escrow deposit requires a verifiable payment signature")
        msg = f"{req.order_id}|{req.payment_id}"
        expected_sig = hmac.new(rp_secret.encode("utf-8"), msg.encode("utf-8"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected_sig, req.signature or ""):
            raise HTTPException(status_code=400, detail="Invalid Razorpay payment signature")
    elif gw in ("stripe", "bank_escrow"):
        if not req.payment_id:
            raise HTTPException(status_code=400, detail="A payment_id reference is required to record this deposit")
    else:
        raise HTTPException(status_code=400, detail="Unsupported gateway")

    hold.payment_verified = True
    hold.payment_id = req.payment_id
    hold.gateway = gw
    if req.order_id:
        hold.gateway_order_id = req.order_id
    await db.commit()
    await db.refresh(hold)

    await log_audit_event(
        db=db, user_id=current_user.id, action="escrow.deposit_verified", entity="escrow_hold",
        metadata_info={"escrow_id": hold.id, "gateway": gw, "payment_id": req.payment_id},
    )
    return _serialize(hold)


@router.post("/escrow/{deal_id}/verify-condition")
async def verify_escrow_condition(
    deal_id: str,
    req: EscrowVerifyConditionRequest,
    admin: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
):
    """Record the outcome of one registry/verification check on a LOCKED hold.
    Platform admin (escrow officer) only — the identity that flips a guarantee
    must be a real authenticated officer, never a self-declared body role. The
    key is whitelisted so the checklist cannot be tampered with arbitrary JSON."""
    if req.check not in RELEASE_CONDITION_KEYS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown escrow condition key")

    hold = await _hold_or_404(db, deal_id)
    if hold.status != EscrowStatus.LOCKED:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"Escrow already {hold.status.value}")

    conditions = dict(hold.conditions or {})
    conditions[req.check] = bool(req.verified)
    hold.conditions = conditions
    await db.commit()
    await db.refresh(hold)

    await log_audit_event(
        db=db, user_id=admin.id, action="escrow.condition_verified", entity="escrow_hold",
        metadata_info={"escrow_id": hold.id, "check": req.check, "verified": req.verified},
    )
    return _serialize(hold)


@router.get("/escrow/{deal_id}/status")
async def get_escrow_status(
    deal_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Escrow status and checklist — restricted to the holding workspace's
    members or a platform admin. Others receive 404."""
    hold = await _hold_or_404(db, deal_id)
    await _assert_hold_access(db, hold, current_user)
    return _serialize(hold)


@router.post("/escrow/{deal_id}/release")
async def release_escrow(
    deal_id: str,
    req: EscrowReleaseRequest,
    admin: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
):
    """Mark an escrow hold released. Authoritative financial transition:
    platform admin only. The releasing admin is recorded (not a body role)."""
    hold = await _hold_or_404(db, deal_id)
    if hold.status != EscrowStatus.LOCKED:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"Escrow already {hold.status.value}")

    blockers = _release_blockers(hold)
    if blockers:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "error": "Escrow cannot be released until every prerequisite is verified",
                **blockers,
            },
        )

    hold.status = EscrowStatus.RELEASED
    hold.release_reason = req.reason
    hold.released_by = admin.id
    await db.commit()
    await db.refresh(hold)

    await log_audit_event(
        db=db, user_id=admin.id, action="escrow.released", entity="escrow_hold",
        metadata_info={"escrow_id": hold.id, "reason": req.reason},
    )
    return _serialize(hold)


@router.post("/escrow/{deal_id}/refund")
async def refund_escrow(
    deal_id: str,
    reason: str = "Title check condition failed",
    admin: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
):
    """Mark an escrow hold refunded to the buyer. Authoritative financial
    transition: platform admin only."""
    hold = await _hold_or_404(db, deal_id)
    if hold.status != EscrowStatus.LOCKED:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"Escrow already {hold.status.value}")

    hold.status = EscrowStatus.REFUNDED
    hold.refund_reason = reason
    await db.commit()
    await db.refresh(hold)

    await log_audit_event(
        db=db, user_id=admin.id, action="escrow.refunded", entity="escrow_hold",
        metadata_info={"escrow_id": hold.id, "reason": reason},
    )
    return _serialize(hold)


# ============================================================================
# 3. Gateway reconciliation — order creation + signed webhooks
# ============================================================================
def _razorpay_webhook_secret() -> str:
    """Webhook signing secret; falls back to the API key secret when a dedicated
    webhook secret is not configured (Razorpay commonly reuses it)."""
    return getattr(settings, "RAZORPAY_WEBHOOK_SECRET", "") or getattr(settings, "RAZORPAY_KEY_SECRET", "")


async def _find_hold_for_webhook(
    db: AsyncSession, deal_id: Optional[str], order_id: Optional[str]
) -> Optional[EscrowHold]:
    """Map a gateway event back to a hold. Order id is the precise key; the
    deal_id echoed in signed notes/metadata is the fallback. Never guesses."""
    if order_id:
        hold = (await db.execute(
            select(EscrowHold).where(EscrowHold.gateway_order_id == order_id)
        )).scalar_one_or_none()
        if hold:
            return hold
    if deal_id:
        hold = (await db.execute(
            select(EscrowHold).where(EscrowHold.deal_id == deal_id)
        )).scalar_one_or_none()
        if hold:
            return hold
    return None


async def _apply_deposit(
    db: AsyncSession, hold: EscrowHold, gateway: str, payment_id: Optional[str], order_id: Optional[str]
) -> dict:
    """Idempotently mark a hold's deposit verified. Re-applying the same event is
    a no-op, so provider retries can never double-count or resurrect a refund."""
    if hold.payment_verified:
        return {"status": "already_reconciled", "deal_id": hold.deal_id, "payment_id": hold.payment_id}
    if hold.status != EscrowStatus.LOCKED:
        return {"status": "ignored_status", "deal_id": hold.deal_id, "escrow_status": hold.status.value}

    hold.payment_verified = True
    if payment_id:
        hold.payment_id = payment_id
    if gateway:
        hold.gateway = gateway
    if order_id and not hold.gateway_order_id:
        hold.gateway_order_id = order_id
    await db.commit()
    await db.refresh(hold)
    return {"status": "reconciled", "deal_id": hold.deal_id, "payment_id": hold.payment_id}


@router.post("/escrow/{deal_id}/create-order", status_code=status.HTTP_201_CREATED)
async def create_escrow_order(
    deal_id: str,
    req: EscrowCreateOrderRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create (or return) a gateway order for a hold's token deposit and persist
    its id so the webhook can reconcile it. Without gateway keys this returns an
    explicit ``simulated`` order and persists NOTHING — dev must never pretend a
    live charge exists."""
    hold = await _hold_or_404(db, deal_id)
    await _assert_hold_access(db, hold, current_user)
    if hold.status != EscrowStatus.LOCKED:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"Escrow already {hold.status.value}")
    if hold.payment_verified:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Deposit already verified for this escrow")

    gw = req.gateway.lower()
    if gw not in ("stripe", "razorpay"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid gateway. Supported: stripe, razorpay")

    if hold.gateway_order_id and hold.gateway == gw:
        return {"gateway": gw, "mode": "existing", "order_id": hold.gateway_order_id, "status": "created"}

    amount_minor = int(round(hold.amount * 100))
    if gw == "razorpay":
        rp_key = getattr(settings, "RAZORPAY_KEY_ID", "")
        rp_secret = getattr(settings, "RAZORPAY_KEY_SECRET", "")
        if not (rp_key and rp_secret):
            return {"gateway": "razorpay", "mode": "simulated",
                    "note": "Configure RAZORPAY_KEY_ID/KEY_SECRET to create a live order.",
                    "amount": amount_minor, "currency": hold.currency, "status": "ready"}
        async with httpx.AsyncClient(timeout=15.0) as client:
            try:
                res = await client.post(
                    "https://api.razorpay.com/v1/orders",
                    auth=(rp_key, rp_secret),
                    json={
                        "amount": amount_minor, "currency": hold.currency,
                        "receipt": f"escrow_{hold.deal_id[:20]}",
                        "notes": {"deal_id": hold.deal_id, "type": "escrow_deposit"},
                    },
                )
                res.raise_for_status()
                data = res.json()
            except Exception as e:
                logger.error(f"Razorpay escrow order error: {e}")
                raise HTTPException(status_code=500, detail="Razorpay order failed")
        hold.gateway = "razorpay"
        hold.gateway_order_id = data.get("id")
        await db.commit()
        await db.refresh(hold)
        await log_audit_event(db=db, user_id=current_user.id, action="escrow.order_created", entity="escrow_hold",
                              metadata_info={"escrow_id": hold.id, "gateway": "razorpay", "order_id": hold.gateway_order_id})
        return {"gateway": "razorpay", "mode": "live", "order_id": hold.gateway_order_id,
                "key_id": rp_key, "amount": data.get("amount"), "currency": data.get("currency"), "status": "created"}

    # stripe
    stripe_key = getattr(settings, "STRIPE_API_KEY", "")
    if not stripe_key:
        return {"gateway": "stripe", "mode": "simulated",
                "note": "Configure STRIPE_API_KEY to create a live checkout session.",
                "amount": amount_minor, "currency": hold.currency, "status": "ready"}
    async with httpx.AsyncClient(timeout=15.0) as client:
        try:
            res = await client.post(
                "https://api.stripe.com/v1/checkout/sessions",
                headers={"Authorization": f"Bearer {stripe_key}"},
                data={
                    "mode": "payment",
                    "line_items[0][price_data][currency]": hold.currency.lower(),
                    "line_items[0][price_data][unit_amount]": amount_minor,
                    "line_items[0][price_data][product_data][name]": f"Teyrano escrow deposit - {hold.deal_id}",
                    "line_items[0][quantity]": 1,
                    "metadata[deal_id]": hold.deal_id,
                    "payment_intent_data[metadata][deal_id]": hold.deal_id,
                    "success_url": "http://localhost:3000/#/deal?s=1",
                    "cancel_url": "http://localhost:3000/#/deal?s=0",
                },
            )
            res.raise_for_status()
            data = res.json()
        except Exception as e:
            logger.error(f"Stripe escrow session error: {e}")
            raise HTTPException(status_code=500, detail="Stripe session failed")
    hold.gateway = "stripe"
    hold.gateway_order_id = data.get("id")
    await db.commit()
    await db.refresh(hold)
    await log_audit_event(db=db, user_id=current_user.id, action="escrow.order_created", entity="escrow_hold",
                          metadata_info={"escrow_id": hold.id, "gateway": "stripe", "order_id": hold.gateway_order_id})
    return {"gateway": "stripe", "mode": "live", "order_id": hold.gateway_order_id,
            "checkout_url": data.get("url"), "status": "created"}


@router.post("/webhooks/{gateway}")
async def payment_webhook(gateway: str, request: Request, db: AsyncSession = Depends(get_db)):
    """Gateway to platform deposit reconciliation.

    Unauthenticated by design: authenticity comes from the HMAC signature over
    the raw body, never a session. Recognised payment-captured events mark the
    matching hold verified idempotently (the gateway is the source of truth);
    everything else is acknowledged with 200 so the provider stops retrying,
    while never fabricating a match."""
    gw = gateway.lower()
    raw = await request.body()

    if gw == "razorpay":
        secret = _razorpay_webhook_secret()
        if not secret:
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Razorpay webhook not configured")
        signature = request.headers.get("X-Razorpay-Signature", "")
        expected = hmac.new(secret.encode("utf-8"), raw, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, signature):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid Razorpay webhook signature")
        try:
            payload = json.loads(raw or b"{}")
        except json.JSONDecodeError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Malformed webhook payload")
        event = payload.get("event", "")
        payment = (payload.get("payload") or {}).get("payment", {}).get("entity", {}) or {}
        if event != "payment.captured" or payment.get("status") != "captured":
            return {"status": "ignored", "event": event}
        notes = payment.get("notes") or {}
        hold = await _find_hold_for_webhook(db, notes.get("deal_id"), payment.get("order_id"))
        if not hold:
            return {"status": "no_match", "event": event}
        result = await _apply_deposit(db, hold, "razorpay", payment.get("id"), payment.get("order_id"))
        await log_audit_event(db=db, user_id=hold.buyer_id, action="payments.webhook_reconciled", entity="escrow_hold",
                              metadata_info={"escrow_id": hold.id, "gateway": "razorpay", "result": result["status"]})
        return result

    if gw == "stripe":
        secret = getattr(settings, "STRIPE_WEBHOOK_SECRET", "")
        if not secret:
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Stripe webhook not configured")
        header = request.headers.get("Stripe-Signature", "")
        timestamp = None
        signatures = []
        for part in header.split(","):
            key, _, value = part.partition("=")
            key = key.strip()
            if key == "t":
                timestamp = value
            elif key == "v1":
                signatures.append(value)
        if not timestamp or not signatures:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing Stripe signature")
        signed_payload = timestamp.encode("utf-8") + b"." + raw
        expected = hmac.new(secret.encode("utf-8"), signed_payload, hashlib.sha256).hexdigest()
        if not any(hmac.compare_digest(expected, sig) for sig in signatures):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid Stripe webhook signature")
        try:
            payload = json.loads(raw or b"{}")
        except json.JSONDecodeError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Malformed webhook payload")
        event = payload.get("type", "")
        obj = (payload.get("data") or {}).get("object", {}) or {}
        if event not in ("checkout.session.completed", "payment_intent.succeeded"):
            return {"status": "ignored", "event": event}
        metadata = obj.get("metadata") or {}
        hold = await _find_hold_for_webhook(db, metadata.get("deal_id"), obj.get("id"))
        if not hold:
            return {"status": "no_match", "event": event}
        payment_id = obj.get("payment_intent") or obj.get("id")
        result = await _apply_deposit(db, hold, "stripe", payment_id, obj.get("id"))
        await log_audit_event(db=db, user_id=hold.buyer_id, action="payments.webhook_reconciled", entity="escrow_hold",
                              metadata_info={"escrow_id": hold.id, "gateway": "stripe", "result": result["status"]})
        return result

    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unsupported gateway")
