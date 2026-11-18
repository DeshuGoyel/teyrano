"""Guardrails slice: public surface privacy, go-live gate, tamper-evident audit.

Locks three properties the product promises:
1. A public payload never carries seller contact/details, exact address, geo
   coordinates, the building name, a document pointer or the raw reply of a
   registry check. (Hard rule: owner identity and exact location are never public
   - and neither is the reviewer who ticked "anonymous".)
2. A listing is a draft until the home has verification evidence; a home with no
   checks cannot be made public through any write path, and an unpublished home is
   not readable by id through a read path either. (Core promise.)
3. The audit trail is append-only and hash-chained; editing a row is detectable
   and points at the exact row, and ORM UPDATE/DELETE is refused. (S00 AC3.)
"""
import pytest
from httpx import AsyncClient
from sqlalchemy import select, text

from tests.conftest import TestSessionLocal
from app.core.audit import AuditChainViolation, verify_audit_chain
from app.core.rbac import log_audit_event
from app.models.models import AuditLog
from app.models.property import (
    Listing,
    ListingStatus,
    ListingType,
    Property,
    PropertyDocument,
    PropertyType,
    ResidentReview,
    VerificationEvent,
    VerificationLevel,
)

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PROPS = "/api/v1/properties"
LISTINGS = "/api/v1/listings"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Guard Seller", "password": PW})
    assert res.status_code == 201, res.text
    headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
    uid = (await client.get(f"{AUTH}/me", headers=headers)).json()["id"]
    return headers, uid


async def _seed_public_listing(email: str):
    """An ACTIVE listing on a property carrying every field that must stay private."""
    async with TestSessionLocal() as session:
        headers, uid = None, None
        from app.core.security import get_password_hash
        from app.models.models import User

        user = User(email=email, name="Guard Seller", password_hash=get_password_hash(PW))
        session.add(user)
        await session.flush()
        prop = Property(
            owner_id=user.id, title="Private Address Villa", city="Panaji",
            address_line1="12 Exact Lane", postal_code="403001",
            society_name="Secret Society", geo_lat=15.49, geo_lng=73.82,
            property_type=PropertyType.VILLA, bedrooms=3, rera_id="RERA-PUB-1",
        )
        session.add(prop)
        await session.flush()
        listing = Listing(
            property_id=prop.id, seller_id=user.id, listing_type=ListingType.SALE,
            asking_price=10_000_000.0, currency="INR", status=ListingStatus.ACTIVE,
        )
        session.add(listing)
        await session.commit()
        return user.id, listing.id, prop.id


# What the seeded rows hold that no anonymous response may repeat.
OWNER_NAME = "Ramesh Kumar"
DEED_POINTER = "https://vault.example/deeds/sale-deed-7-8.pdf"
DEED_FILENAME = "Sale-Deed-Ramesh-Kumar.pdf"
RAW_PLOT = "7/8, Survey 114/2"


async def _seed_evidence(prop_id: str, owner_id: str) -> str:
    """Attach one of each kind of evidence, and return the resident's user id.

    Written as rows the owner's own upload path can produce, because the point is
    what the *public* passport does with them: a document pointer, a registry
    reply and an anonymous review all carry facts about people, not about the home.
    """
    from app.core.security import get_password_hash
    from app.models.models import User

    async with TestSessionLocal() as session:
        resident = User(
            email="guard.resident@secmail.io", name="Ramesh Kumar",
            password_hash=get_password_hash(PW),
        )
        session.add(resident)
        await session.flush()
        session.add(PropertyDocument(
            property_id=prop_id, uploaded_by=owner_id, document_type="title_deed",
            file_url=DEED_POINTER, file_name=DEED_FILENAME,
            notes=f"Owner name on the deed is {OWNER_NAME}; matches the khata.",
            verification_level=VerificationLevel.SOURCE_CHECKED,
            source_name="Karnataka IGR", verified_by=owner_id,
            is_confidential=False,
        ))
        session.add(VerificationEvent(
            property_id=prop_id, field_verified="title",
            evidence_level=VerificationLevel.SOURCE_CHECKED,
            source_name="Karnataka IGR", reviewer_id=owner_id,
            raw_data={"owner_name": OWNER_NAME, "plot": RAW_PLOT},
            limitations="Encumbrance status not checked.",
        ))
        session.add(ResidentReview(
            property_id=prop_id, reviewer_id=resident.id, is_anonymous=True,
            is_verified_resident=True, overall_rating=4.0, water_rating=4,
            noise_level="quiet", review_text="Water is fine on every floor.",
        ))
        await session.commit()
        return resident.id


async def test_public_search_payload_has_no_private_fields(async_client: AsyncClient):
    seller_id, listing_id, _ = await _seed_public_listing("guard.public@secmail.io")

    res = await async_client.get(f"{LISTINGS}/", params={"page_size": 50})
    assert res.status_code == 200, res.text
    item = next(i for i in res.json()["results"] if i["id"] == listing_id)

    assert "seller_id" not in item, "a public search result must not expose the seller's user id"
    brief = item["property"]
    assert brief["rera_id"] == "RERA-PUB-1", "public permit number stays"
    for forbidden in ("owner_id", "address_line1", "postal_code", "society_name", "geo_lat", "geo_lng"):
        assert forbidden not in brief, f"{forbidden} must never be public"


async def test_public_listing_detail_hides_contact_and_address(async_client: AsyncClient):
    _, listing_id, _ = await _seed_public_listing("guard.detail@secmail.io")

    res = await async_client.get(f"{LISTINGS}/{listing_id}")
    assert res.status_code == 200, res.text
    body = res.json()

    assert "seller_id" not in body
    seller = body["seller"]
    assert set(seller) <= {"id", "name"}, f"seller brief leaked fields: {sorted(seller)}"
    for forbidden in ("address_line1", "postal_code", "society_name", "geo_lat", "geo_lng"):
        assert forbidden not in body["property"], f"{forbidden} must never be public"


async def test_the_public_passport_publishes_evidence_but_not_its_private_parts(async_client: AsyncClient):
    """What a passport owes a buyer: that a thing was checked, by which source, when.

    It used to owe that and hand over the pointer to the deed, the deed's filename,
    the uploader's and the reviewer's user ids, the owner's own notes and whatever
    the registry returned in ``raw_data`` - none of which is about the home.
    """
    owner_id, _, pid = await _seed_public_listing("guard.evidence@secmail.io")
    resident_id = await _seed_evidence(pid, owner_id)

    res = await async_client.get(f"{PROPS}/{pid}")
    assert res.status_code == 200, res.text
    body = res.json()

    doc, event, review = body["documents"][0], body["verifications"][0], body["reviews"][0]
    assert doc["document_type"] == "title_deed"
    assert doc["source_name"] == "Karnataka IGR"
    assert doc["verification_level"] == "source_checked"
    assert event["field_verified"] == "title"
    assert event["limitations"] == "Encumbrance status not checked."
    assert review["review_text"] == "Water is fine on every floor."
    assert review["is_anonymous"] is True and review["is_verified_resident"] is True

    for leaked in ("file_url", "file_name", "uploaded_by", "verified_by", "notes"):
        assert leaked not in doc, f"{leaked} left the owner's evidence vault"
    for leaked in ("reviewer_id", "raw_data"):
        assert leaked not in event, f"{leaked} reached the public check history"
    assert "reviewer_id" not in review, "an anonymous review must not sign itself"

    for secret in (DEED_POINTER, DEED_FILENAME, OWNER_NAME, RAW_PLOT, "khata"):
        assert secret not in res.text, f"{secret} reached the public passport"
    for uid in (owner_id, resident_id):
        assert uid not in res.text, f"a user id ({uid}) reached the public passport"


async def test_the_property_list_route_stops_publishing_addresses_and_owners(async_client: AsyncClient):
    """The catalogue endpoint, twenty rows at a time, used to be the whole table's
    addresses and owner ids."""
    owner_id, _, pid = await _seed_public_listing("guard.list@secmail.io")

    res = await async_client.get(f"{PROPS}/", params={"page_size": 50})
    assert res.status_code == 200, res.text
    row = next(r for r in res.json() if r["id"] == pid)
    assert row["title"] == "Private Address Villa" and row["rera_id"] == "RERA-PUB-1"
    for forbidden in ("owner_id", "address_line1", "address_line2", "postal_code",
                      "society_name", "geo_lat", "geo_lng", "country_id", "region_id"):
        assert forbidden not in row, f"{forbidden} must never be public"
    assert "12 Exact Lane" not in res.text and owner_id not in res.text


async def test_an_unpublished_home_is_readable_only_by_its_owner(async_client: AsyncClient):
    """Draft, paused or never-listed: a home nobody published is not public by id.

    Every read surface for it - passport, gallery, review feed and the bulk list -
    answers 404 to a visitor and to a signed-in stranger. The owner still reads
    their own row, and the write response they just caused keeps their address, as
    it must: it is their data going back to them.
    """
    headers, _ = await _register(async_client, "guard.hidden.owner@secmail.io")
    stranger, _ = await _register(async_client, "guard.hidden.nosy@secmail.io")
    prop = await async_client.post(f"{PROPS}/", headers=headers, json={
        "title": "Unlisted Family Home", "address_line1": "4 Private Close", "city": "Pune",
        "state_province": "MH", "postal_code": "411001", "country_code": "IN",
        "property_type": "villa", "bedrooms": 3, "society_name": "Sunbeam Enclave",
    })
    assert prop.status_code == 201, prop.text
    pid = prop.json()["id"]
    assert prop.json()["address_line1"] == "4 Private Close"

    for path in (f"{PROPS}/{pid}", f"{PROPS}/{pid}/media", f"{PROPS}/{pid}/reviews"):
        assert (await async_client.get(path)).status_code == 404, path
        assert (await async_client.get(path, headers=stranger)).status_code == 404, path
        assert (await async_client.get(path, headers=headers)).status_code == 200, path

    listed = await async_client.get(f"{PROPS}/", params={"page_size": 50})
    assert pid not in [r["id"] for r in listed.json()]
    mine = await async_client.get(f"{PROPS}/", params={"page_size": 50}, headers=headers)
    assert pid in [r["id"] for r in mine.json()]


async def test_evidence_documents_are_the_owners_view_not_any_signed_in_callers(
    async_client: AsyncClient
):
    """``GET /properties/{id}/documents`` returns file pointers, filenames, the
    owner's notes and confidential rows. That is the owner's evidence vault, so it
    takes the same guard as the upload next to it: the previous rule was only "is
    signed in", which left every deed pointer one id away from every account."""
    headers, _ = await _register(async_client, "guard.vault.owner@secmail.io")
    stranger, _ = await _register(async_client, "guard.vault.thief@secmail.io")
    prop = await async_client.post(f"{PROPS}/", headers=headers, json={
        "title": "Deed Test House", "address_line1": "1 Deed Rd", "city": "Pune",
        "state_province": "MH", "postal_code": "411001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 2,
    })
    pid = prop.json()["id"]

    upload = await async_client.post(f"{PROPS}/{pid}/documents", headers=headers, json={
        "property_id": pid, "document_type": "title_deed",
        "file_url": "https://vault.example/owner/deed-42.pdf", "file_name": "deed-42.pdf",
        "notes": "Original with the bank.", "is_confidential": True,
    })
    assert upload.status_code == 201, upload.text

    vault = await async_client.get(f"{PROPS}/{pid}/documents", headers=headers)
    assert vault.status_code == 200, vault.text
    assert vault.json()[0]["file_url"] == "https://vault.example/owner/deed-42.pdf"
    assert vault.json()[0]["is_confidential"] is True

    nosy = await async_client.get(f"{PROPS}/{pid}/documents", headers=stranger)
    assert nosy.status_code == 403, nosy.text
    assert (await async_client.get(f"{PROPS}/{pid}/documents")).status_code in (401, 403)


async def test_an_unpublished_listing_is_not_readable_by_id_and_a_draft_read_is_not_a_view(
    async_client: AsyncClient
):
    headers, _ = await _register(async_client, "guard.draft.owner@secmail.io")
    stranger, _ = await _register(async_client, "guard.draft.nosy@secmail.io")
    prop = await async_client.post(f"{PROPS}/", headers=headers, json={
        "title": "Draft Read Flat", "address_line1": "2 Draft Lane", "city": "Pune",
        "state_province": "MH", "postal_code": "411001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 1,
    })
    created = await async_client.post(f"{LISTINGS}/", headers=headers, json={
        "property_id": prop.json()["id"], "listing_type": "sale", "asking_price": 400_000,
    })
    assert created.status_code == 201, created.text
    lid = created.json()["id"]
    assert created.json()["status"] == "draft"

    # A visitor and a signed-in stranger both get "no such listing", never "yours is
    # hidden": the answer must not depend on whether the row exists.
    assert (await async_client.get(f"{LISTINGS}/{lid}")).status_code == 404
    assert (await async_client.get(f"{LISTINGS}/{lid}", headers=stranger)).status_code == 404

    mine = await async_client.get(f"{LISTINGS}/{lid}", headers=headers)
    assert mine.status_code == 200, mine.text
    assert mine.json()["view_count"] == 0, "an owner reading their own draft is not a viewing"

    # A published listing still counts views, and only once per read.
    async with TestSessionLocal() as session:
        row = (await session.execute(select(Listing).where(Listing.id == lid))).scalar_one()
        row.status = ListingStatus.ACTIVE
        await session.commit()
    await async_client.get(f"{LISTINGS}/{lid}")
    after = await async_client.get(f"{LISTINGS}/{lid}")
    assert after.json()["view_count"] == 2, "views are counted, one per read of a live home"


async def test_the_owner_shape_is_the_public_shape_plus_the_private_fields():
    """A drift guard on the split itself.

    If someone adds a column to ``PropertyResponse``, this names it: either it is
    private and belongs on the owner-facing shape only, or it is public and the
    browse route can carry it. Deciding that by accident is how the address got onto
    an anonymous route in the first place.
    """
    from app.schemas.property_os import PropertyPublicItem, PropertyResponse

    private_only = set(PropertyResponse.model_fields) - set(PropertyPublicItem.model_fields)
    assert private_only == {
        "owner_id", "country_id", "region_id", "address_line1", "address_line2",
        "postal_code", "geo_lat", "geo_lng", "society_name",
    }


async def test_new_listing_is_draft_and_cannot_go_live_unverified(async_client: AsyncClient):
    headers, _ = await _register(async_client, "guard.gate@secmail.io")
    prop = await async_client.post(f"{PROPS}/", headers=headers, json={
        "title": "Unchecked Home", "address_line1": "1 Draft St", "city": "Pune",
        "state_province": "MH", "postal_code": "411001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 2,
    })
    assert prop.status_code == 201, prop.text

    created = await async_client.post(f"{LISTINGS}/", headers=headers, json={
        "property_id": prop.json()["id"], "listing_type": "sale", "asking_price": 500_000,
    })
    assert created.status_code == 201, created.text
    listing_id = created.json()["id"]
    assert created.json()["status"] == "draft", "a new listing is never public on creation"

    # It must not appear in public search while it is a draft.
    search = await async_client.get(f"{LISTINGS}/", params={"page_size": 50})
    assert listing_id not in [i["id"] for i in search.json()["results"]]

    # Every path to ACTIVE refuses an unverified home.
    assert (await async_client.post(f"{LISTINGS}/{listing_id}/go-live", headers=headers)).status_code == 409
    assert (await async_client.put(
        f"{LISTINGS}/{listing_id}/status", headers=headers, params={"new_status": "active"}
    )).status_code == 409
    assert (await async_client.put(
        f"{LISTINGS}/{listing_id}", headers=headers, json={"status": "active"}
    )).status_code == 409

    # With verification evidence, publishing succeeds and the listing becomes public.
    async with TestSessionLocal() as session:
        row = (await session.execute(select(Property).where(Property.id == prop.json()["id"]))).scalar_one()
        row.is_verified = True
        await session.commit()

    published = await async_client.post(f"{LISTINGS}/{listing_id}/go-live", headers=headers)
    assert published.status_code == 200, published.text
    assert published.json()["status"] == "active"

    after = await async_client.get(f"{LISTINGS}/", params={"page_size": 50})
    assert listing_id in [i["id"] for i in after.json()["results"]]


async def test_audit_chain_is_append_only_and_detects_tampering():
    async with TestSessionLocal() as session:
        await log_audit_event(session, user_id=None, action="guard.one", entity="test")
        await log_audit_event(session, user_id=None, action="guard.two", entity="test")

        chain = await verify_audit_chain(session)
        assert chain["ok"] is True
        assert chain["checked"] >= 2

        row = (
            await session.execute(select(AuditLog).where(AuditLog.hash.isnot(None)).order_by(AuditLog.created_at.asc()))
        ).scalars().first()

    # ORM edits and deletes are refused outright.
    async with TestSessionLocal() as session:
        doomed = (
            await session.execute(select(AuditLog).where(AuditLog.id == row.id))
        ).scalar_one()
        doomed.action = "tampered"
        with pytest.raises(AuditChainViolation):
            await session.commit()
        await session.rollback()

    async with TestSessionLocal() as session:
        doomed = (
            await session.execute(select(AuditLog).where(AuditLog.id == row.id))
        ).scalar_one()
        await session.delete(doomed)
        with pytest.raises(AuditChainViolation):
            await session.commit()
        await session.rollback()

    # A raw SQL edit (the attacker bypassing the ORM) is caught by the verifier,
    # which names the exact broken row.
    async with TestSessionLocal() as session:
        await session.execute(text("UPDATE audit_logs SET action = 'forged' WHERE id = :i"), {"i": row.id})
        await session.commit()

    async with TestSessionLocal() as session:
        broken = await verify_audit_chain(session)
        assert broken["ok"] is False
        assert broken["broken_id"] == row.id
        assert "changed" in broken["reason"]


async def test_unknown_route_returns_structured_404(async_client: AsyncClient):
    res = await async_client.get("/api/v1/definitely-not-a-route")
    assert res.status_code == 404
    body = res.json()
    assert body["error"]["code"] == "not_found"
    assert "message" in body["error"]
