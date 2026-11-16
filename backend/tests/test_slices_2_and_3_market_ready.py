import hmac
import hashlib
import pytest

from app.services.transaction_workflow import (
    DealStage,
    EscrowPaymentState,
    OfferStatus,
    TransactionIntegrityError,
    apply_offer_action,
    initialize_escrow_hold,
    reconcile_escrow_webhook,
    release_milestone_and_close_deal,
    validate_deal_stage_transition,
    validate_offer_submission,
)


def test_offer_submission_requires_valid_inquiry_and_distinct_parties():
    with pytest.raises(TransactionIntegrityError, match="own listing"):
        validate_offer_submission(
            buyer_id="user-1",
            seller_id="user-1",
            inquiry_status="replied",
            amount=500000,
            currency="AED",
            fx_rate_to_usd=0.2723,
        )

    with pytest.raises(TransactionIntegrityError, match="cancelled inquiry"):
        validate_offer_submission(
            buyer_id="buyer-1",
            seller_id="seller-1",
            inquiry_status="cancelled",
            amount=500000,
            currency="AED",
            fx_rate_to_usd=0.2723,
        )


def test_offer_counter_accept_and_tenant_isolation():
    offer = validate_offer_submission(
        buyer_id="buyer-1",
        seller_id="seller-1",
        inquiry_status="replied",
        amount=1000000,
        currency="AED",
        fx_rate_to_usd=0.2723,
    )
    assert offer["status"] == OfferStatus.SUBMITTED.value
    assert offer["amount_usd"] == 272300.0

    # Wrong seller cannot accept or counter
    with pytest.raises(TransactionIntegrityError, match="Only the receiving seller"):
        apply_offer_action(offer, actor_id="other-seller", action="accept")

    # Seller counters
    countered = apply_offer_action(
        offer, actor_id="seller-1", action="counter", counter_amount=1050000
    )
    assert countered["status"] == OfferStatus.COUNTERED.value
    assert countered["deal_stage"] == DealStage.NEGOTIATION.value

    # Seller accepts
    accepted = apply_offer_action(countered, actor_id="seller-1", action="accept")
    assert accepted["status"] == OfferStatus.ACCEPTED.value
    assert accepted["deal_stage"] == DealStage.OFFER_ACCEPTED.value


def test_escrow_honesty_webhook_reconciliation_and_verification_gate():
    offer = validate_offer_submission(
        buyer_id="buyer-1",
        seller_id="seller-1",
        inquiry_status="replied",
        amount=250000,
        currency="USD",
        fx_rate_to_usd=1.0,
    )
    accepted = apply_offer_action(offer, actor_id="seller-1", action="accept")

    escrow = initialize_escrow_hold(accepted, provider_configured=False)
    # AI Honesty check: must not claim settled before webhook
    assert (
        escrow["payment_state"]
        == EscrowPaymentState.HOLD_RECORDED_PENDING_PROVIDER.value
    )
    assert len(escrow["milestones"]) == 3

    # Cannot close deal before webhook settlement
    with pytest.raises(TransactionIntegrityError, match="settled via verified webhook"):
        release_milestone_and_close_deal(
            escrow,
            kyc_verified=True,
            property_title_verified=True,
            documents_isolated_and_approved=True,
        )

    # Verify signed webhook reconciliation + idempotent replay
    secret = "whsec_test_secret_key"
    payload = b'{"id":"evt_101","type":"payment_intent.succeeded"}'
    sig = hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()

    funded = reconcile_escrow_webhook(
        escrow,
        raw_body=payload,
        signature_header=sig,
        webhook_secret=secret,
        event_id="evt_101",
        event_type="payment_intent.succeeded",
    )
    assert funded["payment_state"] == EscrowPaymentState.SETTLED_BY_WEBHOOK.value
    assert funded["idempotent_replay"] is False

    replay = reconcile_escrow_webhook(
        funded,
        raw_body=payload,
        signature_header=sig,
        webhook_secret=secret,
        event_id="evt_101",
        event_type="payment_intent.succeeded",
    )
    assert replay["idempotent_replay"] is True

    # Cannot close deal if KYC or document vault verification is missing
    with pytest.raises(TransactionIntegrityError, match="KYC, property title"):
        release_milestone_and_close_deal(
            funded,
            kyc_verified=True,
            property_title_verified=False,
            documents_isolated_and_approved=True,
        )

    # Full approval unlocks milestones and closes deal
    closed = release_milestone_and_close_deal(
        funded,
        kyc_verified=True,
        property_title_verified=True,
        documents_isolated_and_approved=True,
    )
    assert closed["deal_stage"] == DealStage.CLOSED_WON.value
    assert all(m["status"] == "released" for m in closed["milestones"])


def test_deal_stage_state_machine_blocks_illegal_jumps():
    with pytest.raises(TransactionIntegrityError):
        validate_deal_stage_transition(DealStage.INQUIRY, DealStage.CLOSED_WON)
    assert (
        validate_deal_stage_transition(
            DealStage.ESCROW_FUNDED, DealStage.VERIFICATION_CLEARED
        )
        == DealStage.VERIFICATION_CLEARED
    )
