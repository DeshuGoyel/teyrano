"""Property trust/evidence write-integrity.

Closes the fabricated-guarantee backdoor where any authenticated user could, by
id alone, attach media / legal documents to someone else's property or mark it
"professional_reviewed" and inflate its public trust score. Also repairs the
latent 500 (property_id was passed twice) and stops one reviewer flooding the
resident-review feed.

Proven here:
1. A non-owner is refused (403) on media, documents and verification events and
   the property's trust is untouched.
2. The owner can attach media, record a verification event, and the property's
   is_verified / trust_score advance as a result.
3. A resident review on a missing property is 404; a second review by the same
   reviewer is 409.
"""
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PROPERTIES = "/api/v1/properties"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Prop User", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _mk_property(client: AsyncClient, hdr) -> str:
    res = await client.post(f"{PROPERTIES}/", headers=hdr, json={
        "title": "Trust Test 2BHK", "address_line1": "9 Registry Rd", "city": "Pune",
        "state_province": "MH", "postal_code": "411001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 2,
    })
    assert res.status_code == 201, res.text
    return res.json()["id"]


async def test_non_owner_cannot_touch_trust_surface(async_client: AsyncClient):
    owner = await _register(async_client, "prop.owner@secmail.io")
    stranger = await _register(async_client, "prop.stranger@secmail.io")
    pid = await _mk_property(async_client, owner)

    media = await async_client.post(f"{PROPERTIES}/{pid}/media", headers=stranger, json={
        "property_id": pid, "media_type": "photo", "url": "https://cdn.example/x.jpg",
    })
    assert media.status_code == 403, media.text

    doc = await async_client.post(f"{PROPERTIES}/{pid}/documents", headers=stranger, json={
        "property_id": pid, "document_type": "title_deed",
        "file_url": "https://cdn.example/t.pdf", "file_name": "t.pdf",
    })
    assert doc.status_code == 403, doc.text

    verify = await async_client.post(f"{PROPERTIES}/{pid}/verify", headers=stranger, json={
        "property_id": pid, "field_verified": "title", "evidence_level": "professional_reviewed",
    })
    assert verify.status_code == 403, verify.text

    # The property's trust must be untouched by the refused attempts. The trust
    # surface is read as its owner: a home with no published listing is 404 to a
    # stranger, so nobody can even ask how unchecked somebody else's house is.
    assert (await async_client.get(f"{PROPERTIES}/{pid}")).status_code == 404
    detail = await async_client.get(f"{PROPERTIES}/{pid}", headers=owner)
    assert detail.status_code == 200
    assert detail.json()["is_verified"] is False
    assert detail.json()["trust_score"] == 0.0


async def test_owner_can_attach_and_verify(async_client: AsyncClient):
    owner = await _register(async_client, "prop.owner2@secmail.io")
    pid = await _mk_property(async_client, owner)

    media = await async_client.post(f"{PROPERTIES}/{pid}/media", headers=owner, json={
        "property_id": pid, "media_type": "photo", "url": "https://cdn.example/y.jpg",
    })
    assert media.status_code == 201, media.text

    verify = await async_client.post(f"{PROPERTIES}/{pid}/verify", headers=owner, json={
        "property_id": pid, "field_verified": "title", "evidence_level": "professional_reviewed",
    })
    assert verify.status_code == 201, verify.text

    # Read back as the owner - the checks below are about the owner's own trust row.
    detail = await async_client.get(f"{PROPERTIES}/{pid}", headers=owner)
    assert detail.json()["is_verified"] is True
    assert detail.json()["trust_score"] == 25.0


async def test_resident_review_missing_property_and_dedupe(async_client: AsyncClient):
    owner = await _register(async_client, "prop.rv.owner@secmail.io")
    reviewer = await _register(async_client, "prop.rv.guest@secmail.io")
    pid = await _mk_property(async_client, owner)

    missing = await async_client.post(
        f"{PROPERTIES}/does-not-exist-0000000000000000000000/reviews",
        headers=reviewer, json={"property_id": "000000000000000000000000000000000000", "overall_rating": 4.0},
    )
    assert missing.status_code == 404, missing.text

    first = await async_client.post(f"{PROPERTIES}/{pid}/reviews", headers=reviewer, json={
        "property_id": pid, "overall_rating": 4.0, "noise_level": "quiet",
    })
    assert first.status_code == 201, first.text

    again = await async_client.post(f"{PROPERTIES}/{pid}/reviews", headers=reviewer, json={
        "property_id": pid, "overall_rating": 2.0,
    })
    assert again.status_code == 409, again.text
