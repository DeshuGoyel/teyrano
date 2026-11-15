"""S25 — consent-only listing intake: what a pushed file may and may not claim.

The spec for these tests is a real artefact, not an invented one:
``bundle_extracted_from_html/teyrano_firecrawl_import.py`` writes an owner-site export
and closes with "They import into Teyrano Pro as drafts with 0/7 checks."
``tests/data/firecrawl_sample.json`` is that CLI's own ``to_foyer()`` output over four
raw Firecrawl JSON-mode payloads (two complete homes, one with no price, one marked
"commercial"), so every key name below is the tool's, including the defaults it fills in
(``bedrooms or 0``, ``property_type or "Apartment"``, ``currency or --currency``).

The claims this file has to earn:

1. A portal source is refused as a *batch*, before anything is written, whether the
   portal is the declared site, one item's page, or a subdomain of it.
2. Consent is recorded as an assertion made by the authenticated account — never by the
   ``agent_id`` in the file — and no sentence about it may read like a check ran.
3. Nothing a source did not state is invented: an unstated bedroom count stays NULL
   instead of becoming a studio, and an unmappable type or purpose is named as missing
   rather than filed under "other".
4. An import cannot raise a verification check, cannot publish a market page, cannot
   attribute a row to somebody else, and cannot put a hot-linked photo on a public
   endpoint.
5. Re-posting the same file is a lookup, not a second portfolio.
"""
import json
import os
from pathlib import Path
from typing import Any, Dict

import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.models.listing_import import ImportSourceType, ListingImport
from app.models.models import AuditLog
from app.models.property import (
    Listing,
    ListingStatus,
    Property,
    PropertyMedia,
    PropertyType,
    VerificationEvent,
    VerificationLevel,
)
from app.models.verification import VerificationRecord
from app.schemas.property_os import ListingPropertyBrief, ListingPublicItem
from app.services import import_guard
from dump_inventory import collect_inventory
from tests.conftest import TestSessionLocal

pytestmark = pytest.mark.asyncio

IMPORTS = "/api/v1/imports"
SAMPLE_FILE = Path(__file__).parent / "data" / "firecrawl_sample.json"

# The 21 domains in the bundle CLI's own BLOCKLIST. The server list is the authority;
# this test is the drift guard the CLI's copy cannot provide.
CLI_BLOCKLIST = [
    "zillow.com", "redfin.com", "realtor.com", "trulia.com", "rightmove.co.uk",
    "zoopla.co.uk", "onthemarket.com", "bayut.com", "propertyfinder.ae", "dubizzle.com",
    "99acres.com", "magicbricks.com", "housing.com", "nobroker.in", "propertyguru.com.sg",
    "realestate.com.au", "domain.com.au", "idealista.com", "immobilienscout24.de",
    "airbnb.com", "compass.com",
]

ADDRESS = "Canal View Tower 2, Business Bay, Dubai"
PHOTO = "https://www.harbourrealty.ae/media/canal-view-01.jpg"


def sample() -> Dict[str, Any]:
    return json.loads(SAMPLE_FILE.read_text(encoding="utf-8"))


def _item(**overrides) -> Dict[str, Any]:
    """One listing in the CLI's own shape, with the fields the endpoint requires."""
    item = {
        "source": {
            "type": "agent_website",
            "url": "https://www.harbourrealty.ae/listings/handmade",
            "consent": {"basis": "site_owner_confirmed", "confirmed_by": "layla"},
            "tool": "firecrawl-v2",
        },
        "agent_id": "layla",
        "purpose": "sale",
        "title": "2BR Apartment, Handmade Test Unit",
        "type": "Apartment",
        "price": 900000,
        "currency": "AED",
        "country": "AE",
        "beds": 2,
        "baths": 2,
        "sqft": 950,
        "address": ADDRESS,
        "tags": ["Balcony"],
        "photos": [PHOTO],
        "checks_done": 0,
    }
    item.update(overrides)
    return item


def batch(*items) -> Dict[str, Any]:
    return {
        "generated_at": "2026-10-14T09:14:47.281006Z",
        "site": "https://www.harbourrealty.ae",
        "count": len(items),
        "listings": list(items),
    }


async def push(client: AsyncClient, token: str, payload: Dict[str, Any]):
    return await client.post(f"{IMPORTS}/", json=payload, headers={"Authorization": f"Bearer {token}"})


async def _counts() -> Dict[str, int]:
    async with TestSessionLocal() as session:
        tables = {
            "imports": ListingImport,
            "properties": Property,
            "listings": Listing,
            "media": PropertyMedia,
            "events": VerificationEvent,
            "records": VerificationRecord,
        }
        return {
            name: len((await session.execute(select(model))).scalars().all())
            for name, model in tables.items()
        }


async def _fetch_import(batch_id: str) -> ListingImport:
    async with TestSessionLocal() as session:
        return await session.get(ListingImport, batch_id)


async def _fetch_home(listing_id: str):
    async with TestSessionLocal() as session:
        listing = await session.get(Listing, listing_id)
        return listing, await session.get(Property, listing.property_id)


# ---------------------------------------------------------------------------
# 1. the source guard is a server rule, not a client courtesy
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("url", [
    "https://bayut.com/properties/for-sale/property-dubai/",
    "https://www.propertyfinder.ae/en/buy/dubai/",
    "https://maps.bayut.com/something",
    "https://www.dubizzle.com/property/apartment-for-rent",
])
async def test_a_portal_source_refuses_the_whole_batch(async_client, seed_test_users, url):
    payload = sample()
    payload["site"] = url
    before = await _counts()

    res = await push(async_client, seed_test_users["owner"]["token"], payload)

    assert res.status_code == 422, res.text
    assert res.json()["detail"]["code"] == "portal_source_blocked"
    # Names the domain it blocked, so the owner is told what to change rather than
    # left guessing which of 24 entries caught them.
    assert import_guard.normalize_domain(url) in res.json()["detail"]["reason"]
    assert await _counts() == before, "a refused batch must not write a single row"


async def test_one_portal_page_inside_an_owner_file_refuses_the_batch(async_client, seed_test_users):
    """The declared site is the owner's; one item's page is Bayut's."""
    payload = sample()
    payload["listings"][1]["source"]["url"] = "https://www.bayut.com/listings/12345"

    res = await push(async_client, seed_test_users["owner"]["token"], payload)

    assert res.status_code == 422
    assert res.json()["detail"]["code"] == "portal_source_blocked"
    assert await _counts() == {"imports": 0, "properties": 0, "listings": 0, "media": 0,
                               "events": 0, "records": 0}


async def test_a_source_that_is_not_a_public_web_address_is_refused(async_client, seed_test_users):
    """Push-only intake never fetches, but a stored provenance still has to be a site."""
    for url in ("file:///etc/passwd", "http://169.254.169.254/latest/meta-data",
                "http://localhost:8000/x", "http://127.0.0.1:5432/"):
        payload = batch(_item())
        payload["site"] = url
        res = await push(async_client, seed_test_users["owner"]["token"], payload)
        assert res.status_code == 422, url
        assert res.json()["detail"]["code"] == "source_url_invalid", url
    assert (await _counts())["imports"] == 0


async def test_the_server_blocklist_contains_every_cli_domain():
    assert all(domain in import_guard.PORTAL_BLOCKLIST for domain in CLI_BLOCKLIST), (
        f"missing: {[d for d in CLI_BLOCKLIST if d not in import_guard.PORTAL_BLOCKLIST]}"
    )


# ---------------------------------------------------------------------------
# 2. consent is an assertion, attributed to the account that made it
# ---------------------------------------------------------------------------

async def test_a_file_without_a_consent_basis_is_refused(async_client, seed_test_users):
    payload = sample()
    for item in payload["listings"]:
        item["source"].pop("consent")

    res = await push(async_client, seed_test_users["owner"]["token"], payload)

    assert res.status_code == 422
    assert res.json()["detail"]["code"] == "consent_basis_missing"
    assert (await _counts())["properties"] == 0


async def test_an_unknown_consent_basis_is_refused_rather_than_softened(async_client, seed_test_users):
    payload = sample()
    payload["listings"][0]["source"]["consent"]["basis"] = "we-asked-nicely"

    res = await push(async_client, seed_test_users["owner"]["token"], payload)

    assert res.status_code == 422
    assert res.json()["detail"]["code"] == "consent_basis_unknown"


async def test_two_different_bases_in_one_file_is_a_refusal_not_a_minimum(async_client, seed_test_users):
    payload = sample()
    payload["listings"][2]["source"]["consent"]["basis"] = "public-record"

    res = await push(async_client, seed_test_users["owner"]["token"], payload)

    assert res.status_code == 422
    assert res.json()["detail"]["code"] == "consent_basis_conflict"


async def test_consent_records_the_account_and_says_so_in_plain_words(async_client, seed_test_users):
    owner = seed_test_users["owner"]["user"]
    res = await push(async_client, seed_test_users["owner"]["token"], sample())
    assert res.status_code == 201, res.text
    body = res.json()

    assert body["consent_basis"] == "site_owner"
    # The account that pushed, not the "layla" the file carries.
    assert body["consent_asserted_by"] == owner.id
    assert body["source_agent_ref"] == "layla", "the file's own claim is kept, verbatim"
    assert body["tool"] == "firecrawl-v2"

    message = body["message"]
    assert "self-attested" in message
    assert "verified" not in message.lower(), message
    assert "No ownership check has been run" in message

    stored = await _fetch_import(body["id"])
    assert stored.consent_asserted_by == owner.id
    # The file's timestamp is not trusted: what is stored is when we were told.
    assert stored.consent_asserted_at is not None


# ---------------------------------------------------------------------------
# 3-5. the happy path, and what it must not touch
# ---------------------------------------------------------------------------

async def test_an_owner_file_becomes_self_declared_drafts_and_nothing_more(async_client, seed_test_users):
    owner = seed_test_users["owner"]["user"]
    res = await push(async_client, seed_test_users["owner"]["token"], sample())
    assert res.status_code == 201, res.text
    body = res.json()

    # Two complete homes land; the priceless penthouse and the "commercial" unit do not.
    assert (body["items_received"], body["items_imported"], body["items_needs_fields"],
            body["items_refused"]) == (4, 2, 2, 0)

    created = [entry for entry in body["report"]["items"] if entry["status"] == "draft_created"]
    assert len(created) == 2
    for entry in created:
        listing, prop = await _fetch_home(entry["listing_id"])
        assert listing.status == ListingStatus.DRAFT
        assert listing.listing_health_score == 0
        assert prop.verification_level == VerificationLevel.SELF_DECLARED
        assert prop.is_verified is False
        assert prop.trust_score == 0
        assert prop.owner_id == owner.id and listing.seller_id == owner.id

    # 0 of 7 is a fact here, not a label: nothing was filed anywhere.
    assert (await _counts())["records"] == 0
    assert (await _counts())["events"] == 0
    assert (await _counts())["imports"] == 1


async def test_drafts_publish_no_market_page_even_after_a_reviewer_makes_one_active(
    async_client, seed_test_users
):
    owner = seed_test_users["owner"]["user"]
    res = await push(async_client, seed_test_users["owner"]["token"], sample())
    body = res.json()

    async with TestSessionLocal() as session:
        empty = await collect_inventory(session)
    assert empty["totals"]["active_listings"] == 0 and empty["cities"] == []

    # Promote one imported home by hand, with a city, and re-read the ledger: the home
    # may now appear, but the address the file carried must still not.
    entry = next(e for e in body["report"]["items"] if e["status"] == "draft_created")
    listing, prop = await _fetch_home(entry["listing_id"])
    async with TestSessionLocal() as session:
        row = await session.get(Listing, listing.id)
        row.status = ListingStatus.ACTIVE
        home = await session.get(Property, prop.id)
        home.city = "Dubai"
        await session.commit()

    async with TestSessionLocal() as session:
        snapshot = await collect_inventory(session)

    assert snapshot["totals"]["active_listings"] == 1
    assert snapshot["cities"][0]["city"] == "Dubai"
    assert ADDRESS not in json.dumps(snapshot), "the private address must not reach the build"


async def test_the_same_file_twice_is_one_batch_not_two_portfolios(async_client, seed_test_users):
    token = seed_test_users["owner"]["token"]
    first = await push(async_client, token, sample())
    assert first.status_code == 201
    after_first = await _counts()

    again = await push(async_client, token, sample())

    assert again.status_code == 200, again.text
    assert again.json()["id"] == first.json()["id"]
    assert again.json()["duplicate"] is True
    assert "Nothing was created a second time" in again.json()["message"]
    assert await _counts() == after_first


async def test_an_absent_bedroom_count_does_not_become_a_studio(async_client, seed_test_users):
    payload = batch(_item(beds=0, baths=None), _item(beds=3, title="Three bedrooms stated"))
    res = await push(async_client, seed_test_users["owner"]["token"], payload)
    assert res.status_code == 201, res.text

    zero, stated = res.json()["report"]["items"]
    home_zero = await _fetch_home(zero["listing_id"])
    assert home_zero[1].bedrooms is None, "the CLI writes 0 for unknown; 0 is not a studio"
    assert home_zero[1].bathrooms is None
    assert any("studio" in warning for warning in zero["warnings"])

    home_stated = await _fetch_home(stated["listing_id"])
    assert home_stated[1].bedrooms == 3
    assert not any("studio" in warning for warning in stated["warnings"])


async def test_a_field_the_database_needs_is_named_not_invented(async_client, seed_test_users):
    payload = batch(
        _item(price=None, title="No price"),
        _item(purpose="commercial", title="Commercial, purpose unstated"),
        _item(type="loft", title="Type loft"),
        _item(currency=None, title="No currency"),
        _item(type=None, purpose=None, title="Neither stated"),
    )
    res = await push(async_client, seed_test_users["owner"]["token"], payload)
    assert res.status_code == 201, res.text
    body = res.json()

    assert body["items_imported"] == 0 and body["items_needs_fields"] == 5
    fields = {entry["fields"][0].split(" ")[0] for entry in body["report"]["items"]}
    assert {"price", "purpose", "property_type", "currency"} <= fields, fields
    assert all(entry["status"] == "needs_fields" for entry in body["report"]["items"])
    assert (await _counts())["properties"] == 0, "a gap is reported, not papered over"


async def test_the_file_cannot_file_a_check(async_client, seed_test_users):
    payload = batch(_item(checks_done=7))
    res = await push(async_client, seed_test_users["owner"]["token"], payload)
    assert res.status_code == 201

    entry = res.json()["report"]["items"][0]
    assert any("verification API" in warning and "nothing was filed" in warning
               for warning in entry["warnings"]), entry["warnings"]
    assert (await _counts())["records"] == 0 and (await _counts())["events"] == 0


async def test_an_agent_id_in_the_file_cannot_write_rows_for_somebody_else(
    async_client, seed_test_users
):
    owner = seed_test_users["owner"]["user"]
    other = seed_test_users["editor"]["user"]
    payload = sample()
    for item in payload["listings"]:
        # The file points every row at somebody else's account id, and drops its own
        # consent signature so the agent_id is the only reference left to keep.
        item["agent_id"] = other.id
        item["source"]["consent"]["confirmed_by"] = None
    # Hostile batch-level keys: the schema ignores unknown fields, and identity comes
    # from the bearer token alone.
    payload.update({"owner_id": other.id, "seller_id": other.id, "workspace_id": "x" * 12})

    res = await push(async_client, seed_test_users["owner"]["token"], payload)
    assert res.status_code == 201, res.text

    async with TestSessionLocal() as session:
        homes = (await session.execute(select(Property))).scalars().all()
        rows = (await session.execute(select(Listing))).scalars().all()
    assert homes and rows
    assert all(home.owner_id == owner.id for home in homes)
    assert all(row.seller_id == owner.id and row.agent_id is None for row in rows)
    # The forged reference is kept verbatim, so a reviewer sees the mismatch; it never
    # decides who owns the row.
    assert (await _fetch_import(res.json()["id"])).source_agent_ref == other.id


async def test_photo_urls_are_held_for_the_owner_and_published_nowhere(
    async_client, seed_test_users
):
    owner = seed_test_users["owner"]["user"]
    res = await push(async_client, seed_test_users["owner"]["token"], sample())
    body = res.json()
    entry = next(e for e in body["report"]["items"] if e["status"] == "draft_created")

    assert entry["photos_held_not_published"] == 3
    assert PHOTO in entry["photo_urls"]
    assert (await _counts())["media"] == 0, "no PropertyMedia row for an image we have no licence to show"

    # Anonymous public surfaces: the gallery of a home nobody published, and both
    # public listing DTOs.
    media = await async_client.get(f"/api/v1/properties/{entry['property_id']}/media")
    assert media.status_code == 404, "an unpublished home's gallery must not be listable by id"
    own = await async_client.get(
        f"/api/v1/properties/{entry['property_id']}/media",
        headers={"Authorization": f"Bearer {seed_test_users['owner']['token']}"},
    )
    assert own.status_code == 200 and own.json() == []
    listing, prop = await _fetch_home(entry["listing_id"])
    for dto in (ListingPublicItem.model_validate(listing), ListingPropertyBrief.model_validate(prop)):
        assert PHOTO not in json.dumps(dto.model_dump(mode="json"))
    async with TestSessionLocal() as session:
        snapshot = await collect_inventory(session)
    assert PHOTO not in json.dumps(snapshot)


async def test_an_imported_draft_is_invisible_on_every_public_surface(
    async_client, seed_test_users
):
    """Nothing an owner has published is readable by a stranger, by id or otherwise.

    The browse list filters to ACTIVE, and both detail routes now refuse a listing
    that is not ACTIVE to anyone but its seller, its agent and an admin: the id is
    not the secret. A seller reading their own draft still gets it back.
    """
    res = await push(async_client, seed_test_users["owner"]["token"], sample())
    entry = next(e for e in res.json()["report"]["items"] if e["status"] == "draft_created")

    browse = await async_client.get("/api/v1/listings/", params={"page_size": 100})
    assert browse.status_code == 200
    assert entry["listing_id"] not in {row["id"] for row in browse.json()["results"]}

    detail = await async_client.get(f"/api/v1/listings/{entry['listing_id']}")
    # 404, not 403: answering "not yours" would confirm an unpublished home exists.
    assert detail.status_code == 404

    mine = await async_client.get(
        f"/api/v1/listings/{entry['listing_id']}",
        headers={"Authorization": f"Bearer {seed_test_users['owner']['token']}"},
    )
    assert mine.status_code == 200, mine.text
    assert mine.json()["status"] == "draft"
    assert ADDRESS not in mine.text and PHOTO not in mine.text
    assert "address_line1" not in mine.json()


async def test_a_draft_property_passport_is_not_readable_by_a_stranger(
    async_client, seed_test_users
):
    """The passport follows the same rule as the listing, and never carries the address.

    ``GET /api/v1/properties/{id}`` used to need no auth and to serialize
    ``PropertyResponse``, which holds ``address_line1`` and ``owner_id``: the
    free-text address an owner file brought in sat on an anonymous route, as it did
    for every hand-made home. It is now ``PropertyDetailResponse`` - the passport a
    buyer needs, without the personal data - and an unpublished home is 404 unless
    the caller owns it.
    """
    res = await push(async_client, seed_test_users["owner"]["token"], sample())
    entry = next(e for e in res.json()["report"]["items"] if e["status"] == "draft_created")
    pid = entry["property_id"]

    anonymous = await async_client.get(f"/api/v1/properties/{pid}")
    assert anonymous.status_code == 404

    owner_token = seed_test_users["owner"]["token"]
    mine = await async_client.get(
        f"/api/v1/properties/{pid}", headers={"Authorization": f"Bearer {owner_token}"}
    )
    assert mine.status_code == 200, mine.text
    for private in ("address_line1", "address_line2", "postal_code", "geo_lat", "geo_lng",
                    "society_name", "owner_id"):
        assert private not in mine.json(), f"{private} leaves the passport route"
    assert ADDRESS not in mine.text

    # Publish it, and the passport opens to the world - still without those fields.
    listing, _ = await _fetch_home(entry["listing_id"])
    async with TestSessionLocal() as session:
        row = await session.get(Listing, listing.id)
        row.status = ListingStatus.ACTIVE
        await session.commit()

    public = await async_client.get(f"/api/v1/properties/{pid}")
    assert public.status_code == 200, public.text
    assert public.json()["title"]
    for private in ("address_line1", "postal_code", "geo_lat", "geo_lng", "society_name", "owner_id"):
        assert private not in public.json(), f"{private} reaches a published passport"
    assert ADDRESS not in public.text


# ---------------------------------------------------------------------------
# 6. scope, size, and the audit trail
# ---------------------------------------------------------------------------

async def test_batches_are_readable_only_by_the_account_that_pushed_them(
    async_client, seed_test_users
):
    owner_token = seed_test_users["owner"]["token"]
    batch_id = (await push(async_client, owner_token, sample())).json()["id"]

    mine = await async_client.get(f"{IMPORTS}/", headers={"Authorization": f"Bearer {owner_token}"})
    assert mine.status_code == 200 and [row["id"] for row in mine.json()] == [batch_id]

    other = seed_test_users["editor"]["token"]
    listing = await async_client.get(f"{IMPORTS}/", headers={"Authorization": f"Bearer {other}"})
    assert listing.status_code == 200 and listing.json() == []
    single = await async_client.get(f"{IMPORTS}/{batch_id}", headers={"Authorization": f"Bearer {other}"})
    # 404, not 403: a 403 would confirm that somebody else's file exists.
    assert single.status_code == 404

    anonymous = await async_client.get(f"{IMPORTS}/")
    assert anonymous.status_code in (401, 403)


async def test_an_oversize_file_is_refused_before_the_database_is_touched(
    async_client, seed_test_users
):
    payload = batch(*[_item(title=f"Home {index}") for index in range(import_guard.MAX_IMPORT_ITEMS + 1)])
    before = await _counts()

    res = await push(async_client, seed_test_users["owner"]["token"], payload)

    assert res.status_code == 413, res.text
    assert res.json()["detail"]["code"] == "batch_too_large"
    assert await _counts() == before


async def test_the_audit_trail_names_the_batch_and_carries_no_listing_content(
    async_client, seed_test_users
):
    res = await push(async_client, seed_test_users["owner"]["token"], sample())
    body = res.json()

    async with TestSessionLocal() as session:
        entries = (await session.execute(
            select(AuditLog).where(AuditLog.action == "import.batch_created")
        )).scalars().all()

    assert len(entries) == 1
    meta = entries[0].metadata_info
    assert meta["batch_id"] == body["id"]
    assert meta["source_domain"] == "harbourrealty.ae"
    assert meta["consent_basis"] == "site_owner"
    assert (meta["items_received"], meta["items_imported"], meta["items_needs_fields"]) == (4, 2, 2)
    blob = json.dumps(meta)
    for leak in (ADDRESS, PHOTO, "Canal View", "layla"):
        assert leak not in blob, f"{leak} does not belong in audit metadata"


async def test_a_refusal_is_audited_too_without_naming_any_listing(async_client, seed_test_users):
    payload = sample()
    payload["site"] = "https://www.bayut.com/properties/for-sale/"
    await push(async_client, seed_test_users["owner"]["token"], payload)

    async with TestSessionLocal() as session:
        entries = (await session.execute(
            select(AuditLog).where(AuditLog.action == "import.batch_refused")
        )).scalars().all()
    assert len(entries) == 1
    assert entries[0].metadata_info["code"] == "portal_source_blocked"
    assert "Canal View" not in json.dumps(entries[0].metadata_info)


# ---------------------------------------------------------------------------
# 7. shape of the surface itself
# ---------------------------------------------------------------------------

async def test_no_portal_is_an_import_source():
    """``PORTAL`` is absent from the enum on purpose: it is not an acceptable basis, so
    there is no value for a row to hold if the guard is ever bypassed."""
    assert {member.value for member in ImportSourceType} == {"agent_website", "public_record"}


async def test_the_sample_fixture_is_the_clis_own_output():
    """The fixture is only a faithful spec while it carries the CLI's key names."""
    keys = set(sample()["listings"][0])
    assert {"source", "agent_id", "mode", "purpose", "title", "type", "price", "currency",
            "beds", "baths", "sqft", "address", "permit", "tags", "photos", "checks_done",
            "status"} <= keys
    assert set(sample()["listings"][0]["source"]) == {"type", "url", "imported_at", "consent", "tool"}
    assert sample()["listings"][0]["source"]["consent"]["basis"] == "site_owner_confirmed"


async def test_anonymous_caller_cannot_submit_an_import(async_client):
    before = await _counts()

    res = await async_client.post(f"{IMPORTS}/", json=sample())

    assert res.status_code == 401, res.text
    assert await _counts() == before, "an unauthenticated write must not reach persistence"


async def test_the_guard_is_reachable_only_through_an_authenticated_route():
    api_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app", "api", "v1")
    source = open(os.path.join(api_dir, "imports.py"), encoding="utf-8").read()
    assert source.count("Depends(get_current_user)") == 3, "every intake route is authenticated"
