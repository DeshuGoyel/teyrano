from datetime import datetime, timedelta, timezone
import pytest
import pytest_asyncio

from app.models.models import User
from app.models.property import Listing, ListingStatus, ListingType, Property, PropertyType, VerificationEvent, VerificationLevel
from app.models.listing_publication import ListingPublication


@pytest_asyncio.fixture
async def db():
    from tests.conftest import TestSessionLocal
    async with TestSessionLocal() as session:
        yield session


async def home(db, *, authorized=True, publication=True, demo=False, available=None,
               city="Mumbai", country="IN", status=ListingStatus.ACTIVE,
               source="owner-provided", index=0):
    user = User(email=f"owner{index}@example.test", name="Owner", password_hash="unused")
    db.add(user)
    await db.flush()
    prop = Property(owner_id=user.id, title=f"Home {index}", city=city, country_code=country,
                    property_type=PropertyType.APARTMENT, geo_lat=19.1234567, geo_lng=72.1234567,
                    address_line1="PRIVATE STREET", is_verified=True)
    db.add(prop)
    await db.flush()
    listing = Listing(property_id=prop.id, seller_id=user.id, listing_type=ListingType.SALE,
                      asking_price=100000 + index, currency="INR", status=status,
                      updated_at=datetime(2026, 1, 1, tzinfo=timezone.utc))
    db.add(listing)
    await db.flush()
    if publication:
        db.add(ListingPublication(listing_id=listing.id, consent_verified=authorized,
               source=source, approx_lat=19.0, approx_lng=72.8, is_demo=demo, is_available=available))
    await db.commit()
    return listing, prop, user


@pytest.mark.asyncio
async def test_empty_database(async_client):
    res = await async_client.get("/api/listings")
    assert res.status_code == 200
    assert res.json() == {"items": [], "page": 1, "total": 0, "empty_reason": "no_authorized_listings"}


@pytest.mark.asyncio
async def test_authorized_but_filters_no_match(db, async_client):
    await home(db)
    for query in ("country=AE", "city=Delhi", "country=AE&city=Mumbai"):
        res = await async_client.get(f"/api/listings?{query}")
        assert res.status_code == 200
        assert res.json() == {"items": [], "page": 1, "total": 0, "empty_reason": "filters_no_match"}


@pytest.mark.asyncio
async def test_exact_contract_and_no_private_data(db, async_client):
    listing, prop, _ = await home(db, available=True, source="agent-provided")
    res = await async_client.get("/api/listings?country=in&city=mUmBaI")
    assert res.status_code == 200
    body = res.json()
    assert set(body) == {"items", "page", "total", "empty_reason"}
    assert body["total"] == 1 and body["empty_reason"] is None
    item = body["items"][0]
    assert set(item) == {"id", "title", "price", "location", "source", "last_updated", "checks_done", "status"}
    assert item["id"] == listing.id
    assert item["price"] == {"amount": 100000, "currency": "INR"}
    assert item["location"] == {"city": "Mumbai", "country": "IN", "approx_lat": 19.0, "approx_lng": 72.8}
    assert item["location"]["approx_lat"] != prop.geo_lat
    assert item["source"] == "agent-provided"
    assert item["checks_done"] == []  # Property.is_verified does not mint checks.
    assert item["status"] == "available"
    assert datetime.fromisoformat(item["last_updated"].replace("Z", "+00:00"))
    assert "PRIVATE STREET" not in res.text and "seller_id" not in res.text


@pytest.mark.asyncio
async def test_pagination_stable_and_total_before_pagination(db, async_client):
    for i in range(5):
        await home(db, index=i)
    pages = [(await async_client.get(f"/api/listings?page={p}&limit=2")).json() for p in (1, 2, 3)]
    assert [len(p["items"]) for p in pages] == [2, 2, 1]
    assert all(p["total"] == 5 for p in pages)
    ids = [item["id"] for p in pages for item in p["items"]]
    assert len(set(ids)) == 5 and ids == sorted(ids)
    beyond = await async_client.get("/api/listings?page=9999999999999999999999999")
    assert beyond.status_code == 200
    assert beyond.json()["items"] == [] and beyond.json()["total"] == 5


@pytest.mark.asyncio
async def test_unauthorized_demo_and_unpublished_never_returned(db, async_client):
    for i, options in enumerate([
        {"authorized": False}, {"publication": False}, {"demo": True},
        {"status": ListingStatus.DRAFT}, {"status": ListingStatus.WITHDRAWN},
    ]):
        await home(db, index=i, **options)
    res = await async_client.get("/api/listings")
    assert res.status_code == 200
    assert res.json()["items"] == []
    # Consented drafts count for the reason, but never expose draft identity/data.
    assert res.json()["empty_reason"] == "filters_no_match"


@pytest.mark.asyncio
async def test_only_unconsented_or_demo_inventory_is_no_authorized_listings(db, async_client):
    await home(db, authorized=False)
    await home(db, index=1, publication=False)
    await home(db, index=2, demo=True)
    body = (await async_client.get("/api/listings")).json()
    assert body == {"items": [], "page": 1, "total": 0, "empty_reason": "no_authorized_listings"}


@pytest.mark.asyncio
@pytest.mark.parametrize("available", [None, False])
async def test_active_is_not_availability(db, async_client, available):
    await home(db, available=available)
    assert (await async_client.get("/api/listings")).json()["items"][0]["status"] == "unknown"


@pytest.mark.asyncio
async def test_consent_revocation_and_default_deny(db, async_client):
    listing, _, _ = await home(db)
    publication = await db.get(ListingPublication, listing.id)
    publication.consent_verified = False
    await db.commit()
    assert (await async_client.get("/api/listings")).json()["items"] == []
    unreviewed, _, _ = await home(db, index=1, publication=False)
    db.add(ListingPublication(listing_id=unreviewed.id, source="owner-provided", approx_lat=19.0, approx_lng=72.8))
    await db.commit()
    # Omitting the consent decision must not publish an otherwise complete row.
    assert (await async_client.get("/api/listings")).json()["items"] == []


@pytest.mark.asyncio
@pytest.mark.parametrize("mode", ["instance", "inventory"])
async def test_demo_instance_never_exposes_rows(db, async_client, monkeypatch, mode):
    from app.core.config import settings
    await home(db)
    if mode == "instance":
        monkeypatch.setattr(settings, "DEMO_MODE", True)
    else:
        monkeypatch.setenv("INVENTORY_IS_DEMO", "1")
    assert (await async_client.get("/api/listings")).json()["items"] == []


@pytest.mark.asyncio
async def test_openapi_documents_exact_route_and_query_types():
    from app.main import app
    operation = app.openapi()["paths"]["/api/listings"]["get"]
    params = {p["name"]: p["schema"] for p in operation["parameters"]}
    assert params["page"]["type"] == "integer" and params["page"]["minimum"] == 1
    assert params["limit"]["default"] == 20 and params["limit"]["maximum"] == 50
    assert set(operation["responses"]) == {"200", "400"}


@pytest.mark.asyncio
async def test_only_current_sourced_checks_are_returned(db, async_client):
    _, prop, reviewer = await home(db)
    now = datetime.now(timezone.utc)
    for field, level, source, expiry in [
        ("photos", VerificationLevel.SOURCE_CHECKED, "Photo inspection", None),
        ("location", VerificationLevel.PROFESSIONAL_REVIEWED, "Site survey", None),
        ("title", VerificationLevel.SELF_DECLARED, "Owner", None),
        ("tax", VerificationLevel.DOCUMENT_UPLOADED, "Upload", None),
        ("expired", VerificationLevel.SOURCE_CHECKED, "Registry", now - timedelta(days=1)),
        ("unsourced", VerificationLevel.SOURCE_CHECKED, None, None),
    ]:
        db.add(VerificationEvent(property_id=prop.id, field_verified=field, evidence_level=level,
            source_name=source, reviewer_id=reviewer.id, verified_at=now - timedelta(days=2), expires_at=expiry))
    await db.commit()
    item = (await async_client.get("/api/listings")).json()["items"][0]
    assert item["checks_done"] == ["location", "photos"]
    db.add(VerificationEvent(property_id=prop.id, field_verified="photos", evidence_level=VerificationLevel.EXCEPTION,
        reviewer_id=reviewer.id, source_name="Review exception", verified_at=now))
    await db.commit()
    assert (await async_client.get("/api/listings")).json()["items"][0]["checks_done"] == ["location"]


@pytest.mark.asyncio
@pytest.mark.parametrize("query", [
    "page=0", "page=-1", "page=abc", "page=1.5", "page=1.0", "page=", "limit=0", "limit=-1",
    "limit=51", "limit=abc", "limit=1.5", "country=IND", "city=%20%20",
])
async def test_invalid_query_is_400(async_client, query):
    res = await async_client.get(f"/api/listings?{query}")
    assert res.status_code == 400
    assert res.json()["detail"][0]["field"] in {"page", "limit", "country", "city"}
