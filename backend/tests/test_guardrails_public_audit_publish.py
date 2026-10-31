"""Guardrails slice: public surface privacy, go-live gate, tamper-evident audit.

Locks three properties the product promises:
1. A public listing payload never carries seller contact/details, exact address,
   geo coordinates or the building name. (Hard rule: owner identity and exact
   location are never public.)
2. A listing is a draft until the home has verification evidence; a home with no
   checks cannot be made public through any write path. (Core promise.)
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
    PropertyType,
)

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PROPS = "/api/v1/properties"
LISTINGS = "/api/v1/listings"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"email": email, "name": "Guard Seller", "password": PW})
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
        return user.id, listing.id


async def test_public_search_payload_has_no_private_fields(async_client: AsyncClient):
    seller_id, listing_id = await _seed_public_listing("guard.public@secmail.io")

    res = await async_client.get(f"{LISTINGS}/", params={"page_size": 50})
    assert res.status_code == 200, res.text
    item = next(i for i in res.json()["results"] if i["id"] == listing_id)

    assert "seller_id" not in item, "a public search result must not expose the seller's user id"
    brief = item["property"]
    assert brief["rera_id"] == "RERA-PUB-1", "public permit number stays"
    for forbidden in ("owner_id", "address_line1", "postal_code", "society_name", "geo_lat", "geo_lng"):
        assert forbidden not in brief, f"{forbidden} must never be public"


async def test_public_listing_detail_hides_contact_and_address(async_client: AsyncClient):
    _, listing_id = await _seed_public_listing("guard.detail@secmail.io")

    res = await async_client.get(f"{LISTINGS}/{listing_id}")
    assert res.status_code == 200, res.text
    body = res.json()

    assert "seller_id" not in body
    seller = body["seller"]
    assert set(seller) <= {"id", "name"}, f"seller brief leaked fields: {sorted(seller)}"
    for forbidden in ("address_line1", "postal_code", "society_name", "geo_lat", "geo_lng"):
        assert forbidden not in body["property"], f"{forbidden} must never be public"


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
