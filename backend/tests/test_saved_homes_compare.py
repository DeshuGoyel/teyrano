"""Tests for Slice S08: Shortlist Comparison Matrix."""
from typing import Optional
import pytest
from sqlalchemy import select

from app.models.models import User, Workspace, AuditLog
from app.models.property import Property, Listing, ListingStatus, ListingType, PropertyType
from app.models.verification import VerificationRecord
from tests.conftest import TestSessionLocal

pytestmark = pytest.mark.asyncio


async def _create_test_home(
    owner_id: str,
    workspace_id: str,
    title: str,
    city: str,
    country_code: str,
    price: float,
    currency: str,
    bedrooms: int,
    carpet_area: float,
    state_province: str = "MH",
    checks: Optional[dict] = None,
) -> dict:
    async with TestSessionLocal() as session:
        prop = Property(
            title=title,
            city=city,
            country_code=country_code,
            state_province=state_province,
            property_type=PropertyType.APARTMENT,
            bedrooms=bedrooms,
            bathrooms=bedrooms,
            carpet_area_sqft=carpet_area,
            address_line1="Test Road 1",
            owner_id=owner_id,
        )
        session.add(prop)
        await session.flush()

        listing = Listing(
            property_id=prop.id,
            seller_id=owner_id,
            asking_price=price,
            currency=currency,
            price_per_sqft=round(price / carpet_area, 2) if carpet_area else None,
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)
        await session.flush()

        if checks is not None:
            v_rec = VerificationRecord(
                property_id=prop.id,
                workspace_id=workspace_id,
                property_title=title,
                city=city,
                checks=checks,
            )
            session.add(v_rec)

        await session.commit()

        return {
            "property_id": prop.id,
            "listing_id": listing.id,
            "title": title,
            "price": price,
            "currency": currency,
            "bedrooms": bedrooms,
            "carpet_area": carpet_area,
        }


async def test_compare_requires_auth(async_client):
    res = await async_client.post(
        "/api/v1/saved-homes/compare",
        json={"listing_ids": ["00000000-0000-0000-0000-000000000001", "00000000-0000-0000-0000-000000000002"]},
    )
    assert res.status_code == 401


async def test_compare_two_listings_matrix_and_costs(async_client, seed_test_users):
    owner_id = seed_test_users["owner"]["user"].id
    ws_id = seed_test_users["workspace_id"]
    token = seed_test_users["editor"]["token"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    home1 = await _create_test_home(
        owner_id=owner_id,
        workspace_id=ws_id,
        title="Bandra Luxury Penthouse",
        city="Mumbai",
        country_code="IN",
        price=50000000.0,
        currency="INR",
        bedrooms=3,
        carpet_area=1500.0,
        state_province="MH",
        checks={
            "check_1": {"passed": True, "source": "Sub-Registrar Index-II", "verified_at": "2026-10-01T10:00:00Z"},
            "check_2": {"passed": True, "source": "Aadhaar e-KYC", "verified_at": "2026-10-01T11:00:00Z"},
            "check_3": {"passed": True, "source": "Society No Dues", "verified_at": "2026-10-02T10:00:00Z"},
        },
    )

    home2 = await _create_test_home(
        owner_id=owner_id,
        workspace_id=ws_id,
        title="Worli Sea Facing High Rise",
        city="Mumbai",
        country_code="IN",
        price=75000000.0,
        currency="INR",
        bedrooms=4,
        carpet_area=2200.0,
        state_province="MH",
        checks={
            "check_1": {"passed": True, "source": "Sub-Registrar Index-II", "verified_at": "2026-10-05T10:00:00Z"},
            "check_2": {"passed": False, "source": "Pending e-KYC", "verified_at": "2026-10-06T10:00:00Z"},
        },
    )

    # Save home1 with a note
    await async_client.post(
        f"/api/v1/saved-homes/{home1['listing_id']}",
        json={"notes": "High priority shortlisted unit"},
        headers=headers,
    )

    # Request comparison
    res = await async_client.post(
        "/api/v1/saved-homes/compare",
        json={"listing_ids": [home1["listing_id"], home2["listing_id"]]},
        headers=headers,
    )
    assert res.status_code == 200
    data = res.json()

    # 1. Properties
    assert len(data["properties"]) == 2
    p1 = next(p for p in data["properties"] if p["listing_id"] == home1["listing_id"])
    p2 = next(p for p in data["properties"] if p["listing_id"] == home2["listing_id"])

    assert p1["title"] == "Bandra Luxury Penthouse"
    assert p1["is_saved"] is True
    assert p1["notes"] == "High priority shortlisted unit"
    assert p1["checks_passed"] == 3

    assert p2["title"] == "Worli Sea Facing High Rise"
    assert p2["is_saved"] is False
    assert p2["notes"] is None
    assert p2["checks_passed"] == 1

    # 2. Verification Matrix (7 rows)
    matrix = data["verification_matrix"]
    assert len(matrix) == 7
    check_keys = [r["key"] for r in matrix]
    assert check_keys == ["check_1", "check_2", "check_3", "check_4", "check_5", "check_6", "check_7"]

    # check_1 row
    check1_row = next(r for r in matrix if r["key"] == "check_1")
    assert check1_row["checks_by_listing"][home1["listing_id"]]["passed"] is True
    assert check1_row["checks_by_listing"][home2["listing_id"]]["passed"] is True

    # check_2 row (p2 failed)
    check2_row = next(r for r in matrix if r["key"] == "check_2")
    assert check2_row["checks_by_listing"][home1["listing_id"]]["passed"] is True
    assert check2_row["checks_by_listing"][home2["listing_id"]]["passed"] is False

    # check_4 row (neither filed)
    check4_row = next(r for r in matrix if r["key"] == "check_4")
    assert check4_row["checks_by_listing"][home1["listing_id"]]["passed"] is None
    assert check4_row["checks_by_listing"][home1["listing_id"]]["filed"] is False

    # 3. All-in Costs
    costs = data["all_in_costs"]
    assert len(costs) == 2
    c1 = next(c for c in costs if c["listing_id"] == home1["listing_id"])
    assert c1["property_price"] == 50000000.0
    assert c1["stamp_duty"] > 0
    assert c1["total_cost"] > c1["property_price"]
    assert len(c1["provenance"]) > 0

    # 4. Deltas
    deltas = data["deltas"]
    assert deltas["lowest_price_listing_id"] == home1["listing_id"]
    assert deltas["largest_area_listing_id"] == home2["listing_id"]
    assert deltas["highest_checks_passed_listing_id"] == home1["listing_id"]


async def test_compare_three_and_four_listings(async_client, seed_test_users):
    owner_id = seed_test_users["owner"]["user"].id
    ws_id = seed_test_users["workspace_id"]
    token = seed_test_users["owner"]["token"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    homes = []
    for i in range(4):
        h = await _create_test_home(
            owner_id=owner_id,
            workspace_id=ws_id,
            title=f"Unit {i+1}",
            city="Mumbai",
            country_code="IN",
            price=2000000.0 + (i * 500000),
            currency="INR",
            bedrooms=2 + (i % 2),
            carpet_area=1000.0 + (i * 200),
        )
        homes.append(h)

    # Compare 3
    res3 = await async_client.post(
        "/api/v1/saved-homes/compare",
        json={"listing_ids": [h["listing_id"] for h in homes[:3]]},
        headers=headers,
    )
    assert res3.status_code == 200
    assert len(res3.json()["properties"]) == 3

    # Compare 4
    res4 = await async_client.post(
        "/api/v1/saved-homes/compare",
        json={"listing_ids": [h["listing_id"] for h in homes]},
        headers=headers,
    )
    assert res4.status_code == 200
    assert len(res4.json()["properties"]) == 4


async def test_compare_invalid_counts_rejected(async_client, seed_test_users):
    ws_id = seed_test_users["workspace_id"]
    token = seed_test_users["owner"]["token"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    # Only 1 listing
    res1 = await async_client.post(
        "/api/v1/saved-homes/compare",
        json={"listing_ids": ["00000000-0000-0000-0000-000000000001"]},
        headers=headers,
    )
    assert res1.status_code == 422

    # 5 listings
    res5 = await async_client.post(
        "/api/v1/saved-homes/compare",
        json={"listing_ids": [f"00000000-0000-0000-0000-00000000000{i}" for i in range(5)]},
        headers=headers,
    )
    assert res5.status_code == 422

    # Duplicate IDs collapsing to 1
    res_dup = await async_client.post(
        "/api/v1/saved-homes/compare",
        json={"listing_ids": ["00000000-0000-0000-0000-000000000001", "00000000-0000-0000-0000-000000000001"]},
        headers=headers,
    )
    assert res_dup.status_code == 422


async def test_compare_nonexistent_listing_returns_404(async_client, seed_test_users):
    owner_id = seed_test_users["owner"]["user"].id
    ws_id = seed_test_users["workspace_id"]
    token = seed_test_users["owner"]["token"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    h = await _create_test_home(
        owner_id=owner_id,
        workspace_id=ws_id,
        title="Unit Real",
        city="Mumbai",
        country_code="IN",
        price=30000000.0,
        currency="INR",
        bedrooms=2,
        carpet_area=900.0,
    )

    res = await async_client.post(
        "/api/v1/saved-homes/compare",
        json={"listing_ids": [h["listing_id"], "00000000-0000-0000-0000-000000000000"]},
        headers=headers,
    )
    assert res.status_code == 404
    assert "not found" in res.json()["detail"].lower()


async def test_compare_audit_event_logged(async_client, seed_test_users):
    owner_id = seed_test_users["owner"]["user"].id
    ws_id = seed_test_users["workspace_id"]
    token = seed_test_users["owner"]["token"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    h1 = await _create_test_home(owner_id, ws_id, "Home A", "Mumbai", "IN", 10000000, "INR", 2, 700)
    h2 = await _create_test_home(owner_id, ws_id, "Home B", "Mumbai", "IN", 12000000, "INR", 2, 750)

    await async_client.post(
        "/api/v1/saved-homes/compare",
        json={"listing_ids": [h1["listing_id"], h2["listing_id"]]},
        headers=headers,
    )

    async with TestSessionLocal() as session:
        logs = (await session.execute(
            select(AuditLog).where(
                AuditLog.user_id == owner_id,
                AuditLog.action == "saved_home.compared",
            )
        )).scalars().all()
        assert len(logs) >= 1
