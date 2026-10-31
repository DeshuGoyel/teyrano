"""Guard: a capability that does not exist must refuse, not report success.

Two places where the code described something it had not done:

1. ``CommunicationsService`` had a "simulation mode" that returned
   ``success: True, status: "delivered_in_sandbox"`` whenever no Twilio/Gupshup
   credentials were configured. Nothing left the process, yet every caller read a
   delivery — so a CRM entry could claim an agent had been notified by WhatsApp.
2. ``/search/voice`` set the budget ceiling to a constant 2 crore for *any*
   transcript containing the word "crore", so "10 crore farmhouses" was filtered as
   "under 2 crore", and it echoed the caller's ``language`` parameter back under the
   name ``language_detected`` as if it had identified one.

The rule these tests lock in: an absent integration returns a refusal with a reason,
and an unmeasured field stays ``None`` rather than wearing a plausible value.
"""
import pytest

from app.api.v1.search_engine import _extract_budget
from app.services.communications import CommunicationsService

pytestmark = pytest.mark.asyncio

SEARCH = "/api/v1/search"


# ---------------------------------------------------------------------------
# 1. Messaging: no provider configured is NOT a delivery
# ---------------------------------------------------------------------------
async def test_whatsapp_without_provider_refuses_instead_of_claiming_delivery():
    """Blank credentials must produce success=False and no 'delivered' language."""
    svc = CommunicationsService()
    svc.twilio_sid = ""
    svc.twilio_token = ""
    svc.gupshup_key = ""

    result = await svc.send_whatsapp_message("+91 98765 43210", "New lead")

    assert result["success"] is False, result
    assert result["delivered"] is False, result
    assert result["provider"] == "not_configured", result
    assert "not sent" in result["error"].lower(), result
    # A sandbox "delivered" status is the exact disguise this test forbids.
    assert "delivered_in_sandbox" not in str(result)


async def test_lead_alert_does_not_present_an_unset_score_as_a_judgement():
    """The CRM stores ai_score=0.0 until a real scorer exists, so 0 means unknown."""
    svc = CommunicationsService()
    svc.twilio_sid = ""
    svc.twilio_token = ""
    svc.gupshup_key = ""

    unscored = await svc.notify_agent_new_lead("+919876543210", "Asha", "Dubai", "AED 2.5M", 0)
    assert "score" not in unscored["message"].lower(), unscored["message"]

    scored = await svc.notify_agent_new_lead("+919876543210", "Asha", "Dubai", "AED 2.5M", 72)
    assert "*Lead score:* 72/100" in scored["message"], scored["message"]


async def test_escrow_message_asserts_a_recorded_hold_not_verified_funds():
    svc = CommunicationsService()
    svc.twilio_sid = ""
    svc.twilio_token = ""
    svc.gupshup_key = ""

    msg = (await svc.notify_offer_and_escrow_hold("+919876543210", "Asha", "AED 25,000", "deal-1"))[
        "message"
    ]
    assert "hold recorded" in msg.lower(), msg
    assert "not confirmed" in msg.lower(), msg
    # "locked in licensed escrow desk" claims the partner already holds the money.
    assert "locked in licensed escrow" not in msg.lower(), msg


# ---------------------------------------------------------------------------
# 2. Voice search: read the amount or say you could not read it
# ---------------------------------------------------------------------------
async def test_budget_is_only_returned_when_the_transcript_states_one():
    assert _extract_budget("gurgaon mein 3bhk chahiye 2 crore budget") == 20_000_000.0
    assert _extract_budget("10.5 crore farmhouse needed") == 105_000_000.0
    assert _extract_budget("flat under 85 lakh in bangalore") == 8_500_000.0
    # The word 'crore' with no number must not invent a ceiling.
    assert _extract_budget("cheap flat in gurgaon under crore budget") is None
    assert _extract_budget("3bhk mumbai") is None


async def test_voice_search_reports_what_it_could_not_understand(async_client):
    res = await async_client.post(
        f"{SEARCH}/voice",
        params={"query_text": "penthouse in the sky with a nice view", "language": "en-IN"},
    )
    assert res.status_code == 200, res.text
    body = res.json()

    assert body["parsed_entities"]["max_budget"] is None, body
    assert "budget" in body["not_understood"], body
    assert body["filters_applied"] == [], body
    assert "not matches" in body["note"].lower(), body["note"]
    # The endpoint never detects a language; it is told one.
    assert "language_detected" not in body, body
    assert body["language_hint"] == "en-IN", body


async def test_voice_search_applies_a_stated_budget(async_client):
    res = await async_client.post(
        f"{SEARCH}/voice", params={"query_text": "3bhk in mumbai under 2 crore"}
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["parsed_entities"]["max_budget"] == 20_000_000.0, body
    assert set(body["filters_applied"]) == {"city", "bedrooms", "max_budget"}, body
    assert body["not_understood"] == [], body
