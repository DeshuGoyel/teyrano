"""Marketing copy must not claim verification the platform never performed.

`/ai/generate-listing` is anonymous and stateless, so anything it emits is a
ready-to-publish draft. It used to assert "100% verified legal title", "clear OC/CC
certification", "High ROI" and "zero society dues" from a bedroom count alone - a
fabricated legal/financial claim shipped under the platform's own name.
"""
import re

from httpx import AsyncClient
import pytest

# Claims that require a document, an inspection or a govt record - never inferable
# from the fields the endpoint is given.
FORBIDDEN = [
    r"verified\s+(legal\s+)?title",
    r"OC/CC",
    r"\bROI\b",
    r"high roi",
    r"zero society dues",
    r"clear certification",
    r"verifiedproperty",
    r"कानूनी जांच",
    r"100% verified",
    r"immediate possession",
    r"luxuryhomes",
]

PAYLOAD = {
    "title": "Park View Residency",
    "property_type": "apartment",
    "bedrooms": 3,
    "city": "Gurugram",
    "amenities": ["Clubhouse", "Infinity Pool", "Tennis Court"],
}


@pytest.mark.asyncio
async def test_listing_draft_contains_no_unverifiable_legal_or_roi_claims(async_client: AsyncClient):
    res = await async_client.post(
        "/api/v1/ai/generate-listing",
        params={
            "title": PAYLOAD["title"],
            "property_type": PAYLOAD["property_type"],
            "bedrooms": PAYLOAD["bedrooms"],
            "city": PAYLOAD["city"],
        },
        json=PAYLOAD["amenities"],
    )
    assert res.status_code == 200, res.text
    body = res.json()

    haystack = " ".join(
        [body["headline"], body["description_en"], body["description_hi"], *body["tags"]]
        + [f"{r['visual']} {r['audio']}" for r in body["reel_script_15s"]]
    )
    # A forbidden phrase is allowed only inside a "CONFIRM:" prompt - i.e. as something
    # the seller has to establish, never as something the platform already asserted.
    claims = " ".join(ln for ln in haystack.split("\n") if "confirm" not in ln.lower())
    for pattern in FORBIDDEN:
        assert not re.search(pattern, claims, re.I), f"draft still asserts {pattern!r}"


@pytest.mark.asyncio
async def test_listing_draft_is_labelled_as_a_template_needing_review(async_client: AsyncClient):
    """The draft is only safe if the seller can see it is unverified work-in-progress."""
    res = await async_client.post(
        "/api/v1/ai/generate-listing",
        params={
            "title": PAYLOAD["title"],
            "property_type": PAYLOAD["property_type"],
            "bedrooms": PAYLOAD["bedrooms"],
            "city": PAYLOAD["city"],
        },
        json=PAYLOAD["amenities"],
    )
    assert res.status_code == 200, res.text
    body = res.json()

    assert body["ai_generated"] is False
    assert body["generated_by"] == "template"
    assert body["requires_human_review"] is True
    assert body["unverified_claims_omitted"]

    # Every fact in the draft traces back to a supplied field.
    assert body["facts_used"]["city"] == "Gurugram"
    assert body["facts_used"]["bedrooms"] == 3
    assert "Clubhouse" in body["description_en"]
    assert "Infinity Pool" in body["facts_used"]["amenities"]


@pytest.mark.asyncio
async def test_missing_facts_stay_placeholders_rather_than_invented_figures(async_client: AsyncClient):
    """Area, price and possession were never supplied, so the draft must ask for them
    instead of manufacturing 'expensive-looking' numbers."""
    res = await async_client.post(
        "/api/v1/ai/generate-listing",
        params={"title": "", "property_type": "villa", "bedrooms": 4, "city": "Pune"},
    )
    assert res.status_code == 200, res.text
    body = res.json()

    assert "CONFIRM" in body["description_en"]
    assert "CONFIRM" in body["description_hi"]
    # No invented specifics.
    for fabricated in ("sqft", "sq.ft", "₹", "crore", "lake view", "Vastu"):
        assert fabricated not in body["description_en"]
    # Nothing was claimed, so nothing was verified: an empty amenities list stays empty.
    assert body["facts_used"]["amenities"] == []
