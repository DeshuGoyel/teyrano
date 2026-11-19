"""Tests for Buyer Tools, Viewing Workflow, Moderation Queue, and Storage Adapter."""
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.models import User, Workspace, RoleEnum, Membership
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from app.services.storage_supabase import SupabaseStorageAdapter


from tests.conftest import TestSessionLocal
from app.core.security import create_access_token, get_password_hash


@pytest.mark.asyncio
async def test_private_collections_workflow(async_client: AsyncClient, seed_test_users):
    owner_info = seed_test_users["owner"]
    buyer = owner_info["user"]
    ws_id = seed_test_users["workspace_id"]
    token = owner_info["token"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    async with TestSessionLocal() as session:
        prop = Property(
            owner_id=buyer.id,
            title="Bandra Sea View 3BHK",
            city="Mumbai",
            country_code="IN",
            property_type=PropertyType.APARTMENT,
            bedrooms=3,
            bathrooms=3,
            carpet_area_sqft=1450.0,
            rera_id="P51800012345",
            rera_authority="MahaRERA",
            rera_verified_date="2026-11-15",
            handover_timeline="Ready to Move",
        )
        session.add(prop)
        await session.flush()

        listing = Listing(
            property_id=prop.id,
            seller_id=buyer.id,
            asking_price=25000000.0,
            currency="INR",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)
        await session.commit()
        listing_id = listing.id

    # 1. Create a Collection
    res = await async_client.post(
        "/api/v1/saved-homes/collections",
        headers=headers,
        json={"name": "Mumbai Shortlist", "description": "3BHK apartments in Bandra", "color": "emerald"},
    )
    assert res.status_code == 201
    col_data = res.json()
    col_id = col_data["id"]
    assert col_data["name"] == "Mumbai Shortlist"

    # 2. Bookmark a listing and assign to the collection
    res_save = await async_client.post(
        f"/api/v1/saved-homes/{listing_id}",
        headers=headers,
        json={"notes": "Checked balcony views", "collection_id": col_id},
    )
    assert res_save.status_code == 201
    saved_item = res_save.json()
    assert saved_item["collection_id"] == col_id
    assert saved_item["notes"] == "Checked balcony views"

    # 3. List collections and verify count
    res_cols = await async_client.get("/api/v1/saved-homes/collections", headers=headers)
    assert res_cols.status_code == 200
    cols = res_cols.json()
    assert len(cols) >= 1
    target_col = next(c for c in cols if c["id"] == col_id)
    assert target_col["item_count"] == 1

    # 4. Filter saved homes by collection
    res_filtered = await async_client.get(f"/api/v1/saved-homes?collection_id={col_id}", headers=headers)
    assert res_filtered.status_code == 200
    filtered_items = res_filtered.json()
    assert len(filtered_items) == 1
    assert filtered_items[0]["listing_id"] == listing_id


@pytest.mark.asyncio
async def test_rent_vs_buy_calculator(async_client: AsyncClient):
    # 1. Verified Jurisdiction (India - Maharashtra)
    res_in = await async_client.post(
        "/api/v1/calculator/rent-vs-buy",
        json={
            "property_price": 10000000.0,
            "monthly_rent": 35000.0,
            "down_payment_pct": 20.0,
            "loan_interest_pct": 8.5,
            "loan_tenure_years": 20,
            "country_code": "IN",
            "state_code": "MH",
            "expected_stay_years": 7,
        },
    )
    assert res_in.status_code == 200
    data_in = res_in.json()
    assert data_in["statutory_tax_verified"] is True
    assert data_in["acquisition_statutory_costs"] is not None
    assert data_in["acquisition_statutory_costs"] > 0
    assert data_in["monthly_emi"] > 0
    assert "MH" in data_in["statutory_tax_caveat"]

    # 2. Unverified Jurisdiction (Fail-Closed)
    res_unverified = await async_client.post(
        "/api/v1/calculator/rent-vs-buy",
        json={
            "property_price": 500000.0,
            "monthly_rent": 2000.0,
            "down_payment_pct": 20.0,
            "loan_interest_pct": 6.5,
            "loan_tenure_years": 25,
            "country_code": "XX",  # Unverified jurisdiction
            "expected_stay_years": 5,
        },
    )
    assert res_unverified.status_code == 200
    data_unv = res_unverified.json()
    assert data_unv["statutory_tax_verified"] is False
    assert data_unv["acquisition_statutory_costs"] is None
    assert "fail-closed" in data_unv["statutory_tax_caveat"].lower()


@pytest.mark.asyncio
async def test_property_brief_workflow(async_client: AsyncClient, seed_test_users):
    owner_info = seed_test_users["owner"]
    buyer = owner_info["user"]
    ws_id = seed_test_users["workspace_id"]
    token = owner_info["token"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    async with TestSessionLocal() as session:
        prop = Property(
            owner_id=buyer.id,
            title="Khar Luxury Villa",
            city="Mumbai",
            country_code="IN",
            property_type=PropertyType.VILLA,
            bedrooms=4,
            bathrooms=4,
        )
        session.add(prop)
        await session.flush()

        listing = Listing(
            property_id=prop.id,
            seller_id=buyer.id,
            asking_price=50000000.0,
            currency="INR",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)
        await session.commit()
        listing_id = listing.id

    # Create Property Brief
    res = await async_client.post(
        "/api/v1/property-briefs",
        headers=headers,
        json={
            "listing_id": listing_id,
            "agreed_price": 49000000.0,
            "currency": "INR",
            "target_handover_date": "2027-03-31",
            "earnest_deposit_pct": 10.0,
            "included_inventory": ["Modular Kitchen", "2 Covered Car Parks", "Italian Marble Flooring"],
            "maintenance_dues_cleared": True,
            "buyer_assumptions": "Subject to clear encumbrance certificate up to current month",
            "status": "draft",
        },
    )
    assert res.status_code == 201
    brief = res.json()
    assert brief["agreed_price"] == 49000000.0
    assert "Modular Kitchen" in brief["included_inventory"]

    # Retrieve brief
    res_get = await async_client.get(f"/api/v1/property-briefs/{brief['id']}", headers=headers)
    assert res_get.status_code == 200
    assert res_get.json()["id"] == brief["id"]


@pytest.mark.asyncio
async def test_human_gated_viewing_workflow(async_client: AsyncClient, seed_test_users):
    owner_info = seed_test_users["owner"]
    buyer = owner_info["user"]
    ws_id = seed_test_users["workspace_id"]
    token = owner_info["token"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    async with TestSessionLocal() as session:
        prop = Property(
            owner_id=buyer.id,
            title="Worli Sea Face 2BHK",
            city="Mumbai",
            country_code="IN",
            property_type=PropertyType.APARTMENT,
        )
        session.add(prop)
        await session.flush()

        listing = Listing(
            property_id=prop.id,
            seller_id=buyer.id,
            asking_price=30000000.0,
            currency="INR",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)
        await session.commit()
        listing_id = listing.id

    # 1. Buyer submits viewing request
    res = await async_client.post(
        "/api/v1/viewings",
        headers=headers,
        json={
            "listing_id": listing_id,
            "viewing_type": "in_person",
            "preferred_slot_1": "2026-11-25 15:00 IST",
            "preferred_slot_2": "2026-11-26 11:00 IST",
            "buyer_notes": "Would like to inspect natural lighting in the living room",
        },
    )
    assert res.status_code == 201
    viewing = res.json()
    assert viewing["status"] == "pending"
    assert viewing["viewing_type"] == "in_person"

    # 2. Host accepts viewing request
    res_accept = await async_client.patch(
        f"/api/v1/viewings/{viewing['id']}/status",
        headers=headers,
        json={
            "status": "accepted",
            "confirmed_slot": "2026-11-25 15:00 IST",
            "host_response_notes": "Confirmed. Agent will meet you at the lobby gate.",
        },
    )
    assert res_accept.status_code == 200
    accepted_viewing = res_accept.json()
    assert accepted_viewing["status"] == "accepted"
    assert accepted_viewing["confirmed_slot"] == "2026-11-25 15:00 IST"


@pytest.mark.asyncio
async def test_listing_moderation_anti_griefing(async_client: AsyncClient, seed_test_users):
    owner_info = seed_test_users["owner"]
    buyer = owner_info["user"]
    buyer_token = owner_info["token"]

    async with TestSessionLocal() as session:
        admin_user = User(
            email="platform_moderator@teyrano.example",
            name="Moderator Admin",
            password_hash=get_password_hash("AdminPass123!"),
            is_admin=True,
        )
        prop = Property(
            owner_id=buyer.id,
            title="Lower Parel Commercial Bay",
            city="Mumbai",
            country_code="IN",
            property_type=PropertyType.COMMERCIAL_OFFICE,
        )
        session.add_all([admin_user, prop])
        await session.flush()

        listing = Listing(
            property_id=prop.id,
            seller_id=buyer.id,
            asking_price=18000000.0,
            currency="INR",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)
        await session.commit()
        admin_token = create_access_token(admin_user.id)
        listing_id = listing.id

    # 1. Buyer submits report
    res_report = await async_client.post(
        "/api/v1/moderation/reports",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "listing_id": listing_id,
            "reason_category": "incorrect_price",
            "details": "Price differs from the builder brochure shared last week.",
        },
    )
    assert res_report.status_code == 201
    report = res_report.json()
    assert report["status"] == "pending"

    # Anti-griefing verification: listing MUST NOT be auto-hidden
    res_listing = await async_client.get(f"/api/v1/listings/{listing_id}")
    assert res_listing.status_code == 200
    assert res_listing.json()["status"] == "active"

    # 2. Admin reviews the report queue
    res_queue = await async_client.get(
        "/api/v1/moderation/reports",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert res_queue.status_code == 200
    queue = res_queue.json()
    assert len(queue) >= 1

    # 3. Admin reviews and resolves report
    res_resolve = await async_client.patch(
        f"/api/v1/moderation/reports/{report['id']}",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "status": "reviewed",
            "admin_notes": "Verified current price matches active mandate with seller.",
            "suspend_listing": False,
        },
    )
    assert res_resolve.status_code == 200
    assert res_resolve.json()["status"] == "reviewed"


def test_supabase_storage_adapter():
    adapter = SupabaseStorageAdapter(mock_mode=True)
    payload = b"Sample property deed checksum test content"
    dest = "deeds/deed_123.pdf"

    # Upload
    key = adapter.upload_file(payload, dest, content_type="application/pdf")
    assert "supabase://" in key
    assert "deed_123.pdf" in key

    # Download
    content = adapter.download_file(key)
    assert content == payload

    # Presigned URL
    url = adapter.get_presigned_url(key, expires_in_seconds=1800)
    assert "mock-supabase.local" in url

    # Delete
    deleted = adapter.delete_file(key)
    assert deleted is True
    assert adapter.download_file(key) is None
