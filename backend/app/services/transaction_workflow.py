"""
Market-Ready Transaction Workflow Service (Slices 2 & 3):
- Offer / Bid Board state machine (SUBMITTED -> COUNTERED / ACCEPTED / REJECTED / WITHDRAWN)
- FX Normalization & Tenant Isolation
- Escrow Hold & Milestone Tracker initialization from ACCEPTED offers
- Verification & Document Vault gate before milestone release or deal closure
- AI/Provider Honesty: Never mark funds 'settled' without a verified provider webhook event.
"""
from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Any, Dict, List, Optional
import hmac
import hashlib
import uuid


class OfferStatus(str, Enum):
    SUBMITTED = "submitted"
    COUNTERED = "countered"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    WITHDRAWN = "withdrawn"
    EXPIRED = "expired"


class DealStage(str, Enum):
    INQUIRY = "inquiry"
    OFFER_SUBMITTED = "offer_submitted"
    NEGOTIATION = "negotiation"
    OFFER_ACCEPTED = "offer_accepted"
    ESCROW_PENDING = "escrow_pending"
    ESCROW_FUNDED = "escrow_funded"
    VERIFICATION_CLEARED = "verification_cleared"
    CLOSED_WON = "closed_won"
    CANCELLED = "cancelled"


class EscrowPaymentState(str, Enum):
    HOLD_RECORDED_PENDING_PROVIDER = "hold_recorded_pending_provider"
    AUTHORIZED_BY_WEBHOOK = "authorized_by_webhook"
    SETTLED_BY_WEBHOOK = "settled_by_webhook"
    REFUNDED = "refunded"


ALLOWED_DEAL_TRANSITIONS: Dict[DealStage, set[DealStage]] = {
    DealStage.INQUIRY: {DealStage.OFFER_SUBMITTED, DealStage.CANCELLED},
    DealStage.OFFER_SUBMITTED: {
        DealStage.NEGOTIATION,
        DealStage.OFFER_ACCEPTED,
        DealStage.CANCELLED,
    },
    DealStage.NEGOTIATION: {
        DealStage.OFFER_ACCEPTED,
        DealStage.CANCELLED,
    },
    DealStage.OFFER_ACCEPTED: {
        DealStage.ESCROW_PENDING,
        DealStage.CANCELLED,
    },
    DealStage.ESCROW_PENDING: {
        DealStage.ESCROW_FUNDED,
        DealStage.CANCELLED,
    },
    DealStage.ESCROW_FUNDED: {
        DealStage.VERIFICATION_CLEARED,
        DealStage.CANCELLED,
    },
    DealStage.VERIFICATION_CLEARED: {
        DealStage.CLOSED_WON,
        DealStage.CANCELLED,
    },
    DealStage.CLOSED_WON: set(),
    DealStage.CANCELLED: set(),
}


class TransactionIntegrityError(ValueError):
    """Raised when an invalid state transition, isolation breach, or honesty rule is violated."""


def validate_deal_stage_transition(current: DealStage, target: DealStage) -> DealStage:
    if current == target:
        return target
    allowed = ALLOWED_DEAL_TRANSITIONS.get(current, set())
    if target not in allowed:
        raise TransactionIntegrityError(
            f"Invalid deal stage transition from '{current.value}' to '{target.value}'."
        )
    return target


def validate_offer_submission(
    *,
    buyer_id: str,
    seller_id: str,
    inquiry_status: Optional[str],
    amount: float,
    currency: str,
    fx_rate_to_usd: float = 1.0,
) -> Dict[str, Any]:
    if buyer_id == seller_id:
        raise TransactionIntegrityError("Buyer cannot submit an offer on their own listing.")
    if inquiry_status in {"cancelled", "rejected"}:
        raise TransactionIntegrityError(
            f"Cannot submit offer on a {inquiry_status} inquiry receipt."
        )
    if amount <= 0:
        raise TransactionIntegrityError("Offer amount must be greater than zero.")
    if fx_rate_to_usd <= 0:
        raise TransactionIntegrityError("Invalid FX rate.")

    normalized_usd = round(amount * fx_rate_to_usd, 2)
    return {
        "offer_id": str(uuid.uuid4()),
        "buyer_id": buyer_id,
        "seller_id": seller_id,
        "amount": round(amount, 2),
        "currency": currency.upper(),
        "amount_usd": normalized_usd,
        "status": OfferStatus.SUBMITTED.value,
        "deal_stage": DealStage.OFFER_SUBMITTED.value,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }


def apply_offer_action(
    offer: Dict[str, Any],
    *,
    actor_id: str,
    action: str,
    counter_amount: Optional[float] = None,
) -> Dict[str, Any]:
    status = OfferStatus(offer["status"])
    buyer_id = offer["buyer_id"]
    seller_id = offer["seller_id"]

    if status in {OfferStatus.REJECTED, OfferStatus.WITHDRAWN, OfferStatus.EXPIRED}:
        raise TransactionIntegrityError(f"Offer is already terminal ({status.value}).")

    updated = dict(offer)
    if action == "withdraw":
        if actor_id != buyer_id:
            raise TransactionIntegrityError("Only the buyer can withdraw their offer.")
        updated["status"] = OfferStatus.WITHDRAWN.value
        updated["deal_stage"] = DealStage.CANCELLED.value

    elif action == "accept":
        if actor_id != seller_id:
            raise TransactionIntegrityError("Only the receiving seller/agent can accept an offer.")
        updated["status"] = OfferStatus.ACCEPTED.value
        updated["deal_stage"] = DealStage.OFFER_ACCEPTED.value

    elif action == "reject":
        if actor_id != seller_id:
            raise TransactionIntegrityError("Only the receiving seller/agent can reject an offer.")
        updated["status"] = OfferStatus.REJECTED.value
        updated["deal_stage"] = DealStage.CANCELLED.value

    elif action == "counter":
        if actor_id != seller_id:
            raise TransactionIntegrityError("Only the receiving seller/agent can counter an offer.")
        if not counter_amount or counter_amount <= 0:
            raise TransactionIntegrityError("Counter-offer requires a positive amount.")
        updated["counter_amount"] = round(counter_amount, 2)
        updated["status"] = OfferStatus.COUNTERED.value
        updated["deal_stage"] = DealStage.NEGOTIATION.value
    else:
        raise TransactionIntegrityError(f"Unsupported offer action: {action}")

    updated["updated_at"] = datetime.now(timezone.utc).isoformat()
    return updated


def initialize_escrow_hold(
    offer: Dict[str, Any],
    *,
    provider_configured: bool = False,
    milestones: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    if offer.get("status") != OfferStatus.ACCEPTED.value:
        raise TransactionIntegrityError("Escrow hold requires an ACCEPTED offer.")

    total_amount = float(offer["amount"])
    default_milestones = milestones or [
        {"title": "Earnest Money Deposit", "percentage": 10.0, "status": "pending"},
        {"title": "Title & KYC Verification", "percentage": 40.0, "status": "pending"},
        {"title": "Final Closing & Handover", "percentage": 50.0, "status": "pending"},
    ]

    pct_sum = round(sum(float(m["percentage"]) for m in default_milestones), 2)
    if pct_sum != 100.0:
        raise TransactionIntegrityError("Escrow milestone percentages must sum to 100.0%.")

    built_milestones = []
    for idx, m in enumerate(default_milestones, start=1):
        built_milestones.append(
            {
                "milestone_id": str(uuid.uuid4()),
                "sequence": idx,
                "title": m["title"],
                "percentage": float(m["percentage"]),
                "amount": round(total_amount * (float(m["percentage"]) / 100.0), 2),
                "status": "pending",
            }
        )

    # AI Honesty Rule: Never claim live provider settlement without a verified webhook
    return {
        "escrow_id": str(uuid.uuid4()),
        "offer_id": offer["offer_id"],
        "buyer_id": offer["buyer_id"],
        "seller_id": offer["seller_id"],
        "total_amount": total_amount,
        "currency": offer["currency"],
        "payment_state": EscrowPaymentState.HOLD_RECORDED_PENDING_PROVIDER.value,
        "provider_live": bool(provider_configured),
        "honesty_disclosure": (
            "Escrow intent recorded in Teyrano ledger; awaiting verified payment provider webhook."
        ),
        "milestones": built_milestones,
        "deal_stage": DealStage.ESCROW_PENDING.value,
        "processed_webhook_ids": [],
    }


def reconcile_escrow_webhook(
    escrow: Dict[str, Any],
    *,
    raw_body: bytes,
    signature_header: str,
    webhook_secret: str,
    event_id: str,
    event_type: str,
) -> Dict[str, Any]:
    if not webhook_secret:
        raise TransactionIntegrityError("Webhook signing secret is not configured.")

    expected_sig = hmac.new(
        webhook_secret.encode("utf-8"), raw_body, hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(expected_sig, signature_header or ""):
        raise TransactionIntegrityError("Invalid webhook signature.")

    updated = dict(escrow)
    seen = list(updated.get("processed_webhook_ids", []))
    if event_id in seen:
        # Idempotent replay safety
        updated["idempotent_replay"] = True
        return updated

    seen.append(event_id)
    updated["processed_webhook_ids"] = seen
    updated["idempotent_replay"] = False

    if event_type == "payment_intent.succeeded":
        updated["payment_state"] = EscrowPaymentState.SETTLED_BY_WEBHOOK.value
        updated["deal_stage"] = DealStage.ESCROW_FUNDED.value
        updated["honesty_disclosure"] = "Funds verified by signed payment provider webhook."
    elif event_type == "payment_intent.amount_capturable_updated":
        updated["payment_state"] = EscrowPaymentState.AUTHORIZED_BY_WEBHOOK.value
        updated["deal_stage"] = DealStage.ESCROW_FUNDED.value

    return updated


def release_milestone_and_close_deal(
    escrow: Dict[str, Any],
    *,
    kyc_verified: bool,
    property_title_verified: bool,
    documents_isolated_and_approved: bool,
) -> Dict[str, Any]:
    if escrow.get("payment_state") != EscrowPaymentState.SETTLED_BY_WEBHOOK.value:
        raise TransactionIntegrityError(
            "Cannot release escrow milestones or close deal until funds are settled via verified webhook."
        )
    if not (kyc_verified and property_title_verified and documents_isolated_and_approved):
        raise TransactionIntegrityError(
            "Cannot release milestones: KYC, property title, and isolated vault documents must be approved."
        )

    updated = dict(escrow)
    updated["milestones"] = [
        {**m, "status": "released"} for m in updated.get("milestones", [])
    ]
    updated["deal_stage"] = DealStage.CLOSED_WON.value
    updated["closed_at"] = datetime.now(timezone.utc).isoformat()
    return updated
