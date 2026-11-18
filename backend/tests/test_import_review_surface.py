"""S12, the read half: the reviewer's side of a consent-only import.

``test_imports_consent.py`` pins what intake *writes*. This file pins what a reviewer can
then ask, which is the question the product has been answering with a policy page:
**who said they were allowed to put this home here, and has anybody checked?**

The claims earned here:

1. Every imported home carries a pointer back to the batch that asserted the right to
   push it, and a home somebody typed by hand carries none. NULL is a real answer here,
   so the pile must not fill it in.
2. The pending-review pile is platform-admin only. An ordinary account cannot read
   another account's provenance, and anonymity is refused rather than ignored.
3. What the pile shows is the assertion and the gaps — source URL, domain, basis, the
   account that made it, when, the fields the file never stated, the photo URLs intake
   held back. It does not show the owner's whole ``report`` blob, an address or an owner
   id, and no sentence about consent may read as though a check ran.
4. A home whose listing its owner published leaves the pile: the reviewer's queue is
   pending work, not a history of the platform.
5. The existing verification queue carries the same provenance, so a reviewer filing
   badge 1 sees where the row came from without a second call.
"""
import json
from typing import Any, Dict

import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.core.config import settings
from app.models.listing_import import ListingImport
from app.models.property import (
    Listing,
    ListingStatus,
    Property,
    PropertyMedia,
    PropertyType,
)
from tests.conftest import TestSessionLocal

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
IMPORTS = "/api/v1/imports"
VERIF = "/api/v1/verifications"
PW = "StrongPass123!"
PILE = f"{IMPORTS}/pending-review"

SOURCE_SITE = "https://www.harbourrealty.ae"
SOURCE_PAGE = "https://www.harbourrealty.ae/listings/canal-view-tower-2"
PHOTO = "https://www.harbourrealty.ae/media/canal-view-01.jpg"
ADDRESS = "Canal View Tower 2, Business Bay, Dubai"


async def _register(client: AsyncClient, email: str, name: str = "Owner") -> Dict[str, str]:
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": name, "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _uid(client: AsyncClient, headers) -> str:
    me = await client.get(f"{AUTH}/me", headers=headers)
    assert me.status_code == 200, me.text
    return me.json()["id"]


async def _as_admin(client: AsyncClient, email: str):
    """Register a bootstrap platform admin, then put the allowlist back.

    The flag comes from ``BOOTSTRAP_ADMIN_EMAILS`` at sign-up, so the monkeypatch has to
    wrap the registration itself, not the request afterwards.
    """
    original = settings.BOOTSTRAP_ADMIN_EMAILS
    settings.BOOTSTRAP_ADMIN_EMAILS = [email]
    try:
        return await _register(client, email, name="Desk Reviewer")
    finally:
        settings.BOOTSTRAP_ADMIN_EMAILS = original


def _item(**overrides) -> Dict[str, Any]:
    """One listing in the CLI's own shape (the same keys the intake sample file uses)."""
    item = {
        "source": {
            "type": "agent_website",
            "url": SOURCE_PAGE,
            "consent": {"basis": "site_owner_confirmed", "confirmed_by": "layla"},
            "tool": "firecrawl-v2",
        },
        "agent_id": "layla",
        "purpose": "sale",
        "title": "2BR Apartment, Canal View Tower 2",
        "type": "Apartment",
        "price": 900000,
        "currency": "AED",
        "country": "AE",
        "beds": 2,
        "baths": 2,
        "sqft": 950,
        "address": ADDRESS,
        "photos": [PHOTO],
        "checks_done": 0,
    }
    item.update(overrides)
    return item


def batch(*items) -> Dict[str, Any]:
    return {
        "generated_at": "2026-10-14T09:14:47.281006Z",
        "site": SOURCE_SITE,
        "count": len(items),
        "listings": list(items),
    }


async def push(client: AsyncClient, headers, payload: Dict[str, Any]):
    return await client.post(f"{IMPORTS}/", json=payload, headers=headers)


async def _publish(property_id: str) -> None:
    """Promote the home's draft to ACTIVE the way go-live does, minus the evidence it
    would need: this test is about what leaves the reviewer's pile, not about earning a
    publication - ``test_imports_consent.py`` already pins the gate itself."""
    async with TestSessionLocal() as session:
        listing = (await session.execute(
            select(Listing).where(Listing.property_id == property_id)
        )).scalar_one()
        listing.status = ListingStatus.ACTIVE
        await session.commit()


# ---------------------------------------------------------------------------
# The link itself
# ---------------------------------------------------------------------------
async def test_an_imported_home_points_at_the_file_that_asserted_it(async_client: AsyncClient):
    owner = await _register(async_client, "s12.link@secmail.io")
    res = await push(async_client, owner, batch(_item()))
    assert res.status_code == 201, res.text
    body = res.json()
    property_id = body["report"]["items"][0]["property_id"]

    async with TestSessionLocal() as session:
        prop = await session.get(Property, property_id)
        # Not a copy of the provenance: a pointer. One row describes the assertion, and
        # editing that row must not leave twelve homes each holding their own stale text.
        assert prop.listing_import_id == body["id"]
        assert prop.verification_level.name == "SELF_DECLARED"


async def test_a_home_somebody_typed_by_hand_carries_no_assertion(async_client: AsyncClient):
    owner = await _register(async_client, "s12.hand@secmail.io")
    uid = await _uid(async_client, owner)
    async with TestSessionLocal() as session:
        prop = Property(owner_id=uid, title="Flat I typed myself", city="Dubai",
                        property_type=PropertyType.APARTMENT)
        session.add(prop)
        await session.commit()
        typed_id = prop.id

    admin = await _as_admin(async_client, "s12.hand.admin@secmail.io")
    pile = await async_client.get(PILE, headers=admin)
    assert pile.status_code == 200, pile.text
    ids = [item["property_id"] for item in pile.json()["items"]]
    # Absent, not present-with-empty-provenance: a hand-created home has no assertion to
    # review, and showing one would invite a reviewer to "confirm" a claim nobody made.
    assert typed_id not in ids


# ---------------------------------------------------------------------------
# Who may read the pile
# ---------------------------------------------------------------------------
async def test_the_pending_review_pile_is_platform_admin_only(async_client: AsyncClient):
    owner = await _register(async_client, "s12.gate@secmail.io")
    assert (await async_client.get(PILE)).status_code == 401

    stranger = await _register(async_client, "s12.gate.stranger@secmail.io")
    # 403, not 404: this route does not disclose per-row existence, and "you are not the
    # desk" is a fact about the caller rather than about any owner's file.
    denied = await async_client.get(PILE, headers=stranger)
    assert denied.status_code == 403, denied.text

    admin = await _as_admin(async_client, "s12.gate.admin@secmail.io")
    ok = await async_client.get(PILE, headers=admin)
    assert ok.status_code == 200, ok.text

    # The owner's own file stays theirs: reading the pile is not a back door to a batch.
    own = await async_client.get(f"{IMPORTS}/{(await push(async_client, owner, batch(_item()))).json()['id']}",
                                 headers=stranger)
    assert own.status_code == 404, own.text


async def test_the_pile_names_the_assertion_without_polishing_it(async_client: AsyncClient):
    owner = await _register(async_client, "s12.note@secmail.io")
    owner_id = await _uid(async_client, owner)
    res = await push(async_client, owner, batch(_item()))
    assert res.status_code == 201, res.text
    body = res.json()
    property_id = body["report"]["items"][0]["property_id"]

    admin = await _as_admin(async_client, "s12.note.admin@secmail.io")
    pile = await async_client.get(PILE, headers=admin)
    item = next(i for i in pile.json()["items"] if i["property_id"] == property_id)
    prov = item["provenance"]

    assert prov["source_url"] == SOURCE_SITE
    assert prov["source_domain"] == "harbourrealty.ae"
    assert prov["source_type"] == "agent_website"
    assert prov["tool"] == "firecrawl-v2"
    assert prov["consent_basis"] == "site_owner"
    # The account that pushed, never the string the file carried.
    assert prov["consent_asserted_by"] == owner_id
    assert prov["source_agent_ref"] == "layla"
    assert prov["listing_import_id"] == body["id"]

    note = prov["assertion_note"].lower()
    assert "no ownership check has been run" in note
    assert "self-attested" in note
    # The word "verified" is kept away from consent by test, in this payload too.
    assert "verified" not in note
    assert "dns" in note  # says what is missing, not just what is present

    # The home is still exactly as unproven as intake left it.
    assert item["verification_level"] == "self_declared"
    assert item["listing_type"] == "sale"
    assert item["asking_price"] == 900000
    assert item["currency"] == "AED"


async def test_the_pile_shows_the_gaps_the_file_left_and_holds_the_rest_back(
    async_client: AsyncClient,
):
    owner = await _register(async_client, "s12.gaps@secmail.io")
    res = await push(async_client, owner, batch(
        # Everything the database needs, stated: no city gap, no area of unknown basis,
        # no default the file never argued for.
        _item(city="Dubai", sqft=None, negotiable=True),
        _item(title="Villa With Nothing Said About It", beds=0, baths=0),
    ))
    assert res.status_code == 201, res.text
    clean_id, gappy_id = [e["property_id"] for e in res.json()["report"]["items"]]

    admin = await _as_admin(async_client, "s12.gaps.admin@secmail.io")
    pile = await async_client.get(PILE, headers=admin)
    by_id = {i["property_id"]: i for i in pile.json()["items"]}

    clean = by_id[clean_id]
    assert clean["bedrooms"] == 2
    assert clean["city"] == "Dubai"
    assert clean["warnings"] == []
    assert clean["fields_not_stated"] == []
    assert clean["source_page"] == SOURCE_PAGE
    # The URLs intake refused to publish are named for the reviewer, because deciding
    # whether they may be published is the reviewer's call to make - and none of them
    # became a media row on the way here.
    assert clean["photo_urls_held_not_published"] == [PHOTO]

    gappy = by_id[gappy_id]
    # A 0 from the CLI is an absence, and it stays one; the reviewer is told about it
    # rather than handed a studio to publish.
    assert gappy["bedrooms"] is None
    assert gappy["city"] is None
    joined = " | ".join(gappy["warnings"])
    assert "bedroom count read as 0" in joined
    assert "city not stated" in joined
    assert "carpet or built-up" in joined
    assert "negotiability was never stated" in joined
    assert gappy["photo_urls_held_not_published"] == [PHOTO]

    async with TestSessionLocal() as session:
        media_rows = (await session.execute(
            select(PropertyMedia).where(
                PropertyMedia.property_id.in_([clean_id, gappy_id])
            )
        )).scalars().all()
        assert media_rows == []


async def test_a_published_home_leaves_the_reviewers_pile(async_client: AsyncClient):
    owner = await _register(async_client, "s12.leaves@secmail.io")
    res = await push(async_client, owner, batch(
        _item(), _item(title="Second Flat, Canal View Tower 2"),
    ))
    assert res.status_code == 201, res.text
    keep_id, publish_id = [e["property_id"] for e in res.json()["report"]["items"]]

    admin = await _as_admin(async_client, "s12.leaves.admin@secmail.io")
    before = await async_client.get(PILE, headers=admin)
    ids = {i["property_id"] for i in before.json()["items"]}
    assert {keep_id, publish_id} <= ids

    await _publish(publish_id)
    after = await async_client.get(PILE, headers=admin)
    ids = {i["property_id"] for i in after.json()["items"]}
    # The pile is pending work: publishing it was the decision, so the home is gone.
    assert publish_id not in ids
    assert keep_id in ids


async def test_the_count_says_what_is_on_the_page_when_the_page_is_a_page(
    async_client: AsyncClient,
):
    owner = await _register(async_client, "s12.bound@secmail.io")
    res = await push(async_client, owner, batch(
        _item(title="A, Canal View"), _item(title="B, Canal View"), _item(title="C, Canal View"),
    ))
    assert res.status_code == 201, res.text

    admin = await _as_admin(async_client, "s12.bound.admin@secmail.io")
    limited = await async_client.get(PILE, headers=admin, params={"limit": 2})
    assert limited.status_code == 200, limited.text
    body = limited.json()
    assert len(body["items"]) == 2
    assert body["queue_length"] == 2
    assert body["truncated"] is True  # "here are 2, and there is more" - not "there are 2"

    whole = await async_client.get(PILE, headers=admin, params={"limit": 200})
    assert whole.json()["truncated"] is False
    assert whole.json()["queue_length"] >= 3


# ---------------------------------------------------------------------------
# The batch row survives, and so does the pointer
# ---------------------------------------------------------------------------
async def test_a_re_pushed_file_creates_no_second_home_and_moves_no_pointer(
    async_client: AsyncClient,
):
    owner = await _register(async_client, "s12.dup@secmail.io")
    payload = batch(_item())
    first = await push(async_client, owner, payload)
    assert first.status_code == 201, first.text
    property_id = first.json()["report"]["items"][0]["property_id"]

    again = await push(async_client, owner, payload)
    assert again.status_code == 200, again.text
    assert again.json()["duplicate"] is True

    async with TestSessionLocal() as session:
        prop = await session.get(Property, property_id)
        assert prop.listing_import_id == first.json()["id"]
        batches = (await session.execute(
            select(ListingImport).where(
                ListingImport.owner_id == first.json()["consent_asserted_by"]
            )
        )).scalars().all()
        assert len(batches) == 1


# ---------------------------------------------------------------------------
# The verification queue, which a reviewer already uses
# ---------------------------------------------------------------------------
async def test_the_audit_queue_shows_provenance_next_to_the_badges(async_client: AsyncClient):
    owner = await _register(async_client, "s12.queue@secmail.io", name="Queue Owner")
    res = await push(async_client, owner, batch(_item()))
    assert res.status_code == 201, res.text
    property_id = res.json()["report"]["items"][0]["property_id"]

    filed = await async_client.post(f"{VERIF}/audit-badge", headers=owner, json={
        "property_id": property_id, "badge_number": 1, "passed": False,
        "registry_source": "Dubai Land Department", "reference_number": "DLD-1",
    })
    assert filed.status_code == 200, filed.text

    queue = await async_client.get(f"{VERIF}/queue", headers=owner)
    assert queue.status_code == 200, queue.text
    entry = next(i for i in queue.json()["items"] if i["property_id"] == property_id)
    assert entry["passed_checks"] == 0  # a filed-and-failed check is still filed
    assert entry["provenance"]["source_url"] == SOURCE_SITE
    assert entry["provenance"]["consent_basis"] == "site_owner"
    assert "no ownership check has been run" in entry["provenance"]["assertion_note"].lower()

    # A home the same owner typed by hand, audited too, reads as having no assertion
    # rather than as an assertion with blanks in it.
    uid = await _uid(async_client, owner)
    async with TestSessionLocal() as session:
        typed = Property(owner_id=uid, title="Typed Flat", city="Dubai",
                         property_type=PropertyType.APARTMENT)
        session.add(typed)
        await session.commit()
        typed_id = typed.id
    await async_client.post(f"{VERIF}/audit-badge", headers=owner, json={
        "property_id": typed_id, "badge_number": 1, "passed": True,
        "registry_source": "MahaRERA Portal", "reference_number": "MHR-1",
    })
    queue = await async_client.get(f"{VERIF}/queue", headers=owner)
    typed_entry = next(i for i in queue.json()["items"] if i["property_id"] == typed_id)
    assert typed_entry["provenance"] is None


async def test_neither_review_surface_leaks_the_owner_s_private_fields(async_client: AsyncClient):
    owner = await _register(async_client, "s12.leak@secmail.io")
    res = await push(async_client, owner, batch(_item()))
    property_id = res.json()["report"]["items"][0]["property_id"]

    admin = await _as_admin(async_client, "s12.leak.admin@secmail.io")
    pile = await async_client.get(PILE, headers=admin)
    assert pile.status_code == 200, pile.text
    item = next(i for i in pile.json()["items"] if i["property_id"] == property_id)

    # The reviewer sees the gaps and the assertion. They do not get the batch's report
    # blob, the street address, or the owner's account id on a plate.
    assert "report" not in item
    assert "owner_id" not in item
    assert ADDRESS not in pile.text
    assert json.dumps(item["provenance"])

    queue = await async_client.get(f"{VERIF}/queue", headers=owner)
    assert ADDRESS not in queue.text
