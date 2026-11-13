"""Tests for S07 Saved Homes / Buyer Wishlist."""
from typing import Optional
import pytest
from sqlalchemy import select

from app.models.models import User, Workspace, Membership, RoleEnum, AuditLog
from app.models.property import Property, Listing, ListingStatus, ListingType, PropertyType
from app.models.verification import VerificationRecord
from app.core.security import create_access_token, get_password_hash
from tests.conftest import TestSessionLocal

pytestmark = pytest.mark.asyncio


async def _create_seed_listing(owner_id: str, workspace_id: Optional[str] = None):
    """Seed a property with an active listing and verification record."""
    async with TestSessionLocal() as session:
        if not workspace_id:
            ws = Workspace(name="Test Prop WS", owner_id=owner_id)
            session.add(ws)
            await session.flush()
            workspace_id = ws.id

        prop = Property(
            title="Luxury Sea Facing 3BHK",
            city="Mumbai",
            country_code="IN",
            state_province="MH",
            property_type=PropertyType.APARTMENT,
            bedrooms=3,
            bathrooms=3,
            carpet_area_sqft=1450.0,
            address_line1="Bandra West",
            owner_id=owner_id,
        )
        session.add(prop)
        await session.flush()

        listing = Listing(
            property_id=prop.id,
            seller_id=owner_id,
            asking_price=45000000.0,
            currency="INR",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)
        await session.flush()

        v_rec = VerificationRecord(
            property_id=prop.id,
            workspace_id=workspace_id,
            property_title=prop.title,
            city=prop.city,
            checks={
                "check_1": {"passed": True, "source": "Sub-Registrar Office", "verified_at": "2026-10-15T10:00:00"},
                "check_2": {"passed": True, "source": "Title Search Report", "verified_at": "2026-10-16T12:00:00"},
                "check_3": {"passed": False, "source": "Society NOC", "verified_at": "2026-10-17T09:00:00"},
            },
        )
        session.add(v_rec)
        await session.commit()

        return {
            "property_id": prop.id,
            "listing_id": listing.id,
            "title": prop.title,
            "price": listing.asking_price,
            "currency": listing.currency,
        }


async def test_saved_homes_requires_auth(async_client, seed_test_users):
    seed = await _create_seed_listing(seed_test_users["owner"]["user"].id)
    res = await async_client.get("/api/v1/saved-homes")
    assert res.status_code == 401

    res = await async_client.post(f"/api/v1/saved-homes/{seed['listing_id']}")
    assert res.status_code == 401


async def test_save_and_list_saved_homes(async_client, seed_test_users):
    seed = await _create_seed_listing(seed_test_users["owner"]["user"].id)
    token = seed_test_users["editor"]["token"]
    ws_id = seed_test_users["workspace_id"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    # Initially empty
    res = await async_client.get("/api/v1/saved-homes", headers=headers)
    assert res.status_code == 200
    assert res.json() == []

    # Save listing with note
    res = await async_client.post(
        f"/api/v1/saved-homes/{seed['listing_id']}",
        json={"notes": "Shortlisted for Mumbai site visit next month"},
        headers=headers,
    )
    assert res.status_code == 201
    data = res.json()
    assert data["listing_id"] == seed["listing_id"]
    assert data["property_id"] == seed["property_id"]
    assert data["title"] == seed["title"]
    assert data["city"] == "Mumbai"
    assert data["country_code"] == "IN"
    assert data["asking_price"] == seed["price"]
    assert data["notes"] == "Shortlisted for Mumbai site visit next month"
    assert data["checks_passed"] == 2
    assert data["checks_filed"] == 3
    assert data["checks_total"] == 7

    # List saved homes
    res = await async_client.get("/api/v1/saved-homes", headers=headers)
    assert res.status_code == 200
    items = res.json()
    assert len(items) == 1
    assert items[0]["listing_id"] == seed["listing_id"]
    assert items[0]["notes"] == "Shortlisted for Mumbai site visit next month"


async def test_saved_homes_status_endpoint(async_client, seed_test_users):
    seed = await _create_seed_listing(seed_test_users["owner"]["user"].id)
    token = seed_test_users["viewer"]["token"]
    ws_id = seed_test_users["workspace_id"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    # Before save
    res = await async_client.get(f"/api/v1/saved-homes/{seed['listing_id']}/status", headers=headers)
    assert res.status_code == 200
    assert res.json()["is_saved"] is False

    # Save
    await async_client.post(
        f"/api/v1/saved-homes/{seed['listing_id']}",
        json={"notes": "Viewer private note"},
        headers=headers,
    )

    # After save
    res = await async_client.get(f"/api/v1/saved-homes/{seed['listing_id']}/status", headers=headers)
    assert res.status_code == 200
    status_data = res.json()
    assert status_data["is_saved"] is True
    assert status_data["notes"] == "Viewer private note"
    assert status_data["saved_at"] is not None


async def test_update_saved_notes(async_client, seed_test_users):
    seed = await _create_seed_listing(seed_test_users["owner"]["user"].id)
    token = seed_test_users["owner"]["token"]
    ws_id = seed_test_users["workspace_id"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    # Save listing
    await async_client.post(
        f"/api/v1/saved-homes/{seed['listing_id']}",
        headers=headers,
    )

    # Update note
    res = await async_client.patch(
        f"/api/v1/saved-homes/{seed['listing_id']}/notes",
        json={"notes": "Updated note: Verified registry check 1 and 2 passed"},
        headers=headers,
    )
    assert res.status_code == 200
    assert res.json()["notes"] == "Updated note: Verified registry check 1 and 2 passed"

    # Status check confirms updated note
    res = await async_client.get(f"/api/v1/saved-homes/{seed['listing_id']}/status", headers=headers)
    assert res.json()["notes"] == "Updated note: Verified registry check 1 and 2 passed"


async def test_unsave_listing(async_client, seed_test_users):
    seed = await _create_seed_listing(seed_test_users["owner"]["user"].id)
    token = seed_test_users["owner"]["token"]
    ws_id = seed_test_users["workspace_id"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    # Save
    await async_client.post(
        f"/api/v1/saved-homes/{seed['listing_id']}",
        headers=headers,
    )

    # Unsave
    res = await async_client.delete(f"/api/v1/saved-homes/{seed['listing_id']}", headers=headers)
    assert res.status_code == 204

    # Status is now false
    res = await async_client.get(f"/api/v1/saved-homes/{seed['listing_id']}/status", headers=headers)
    assert res.json()["is_saved"] is False

    # List is empty
    res = await async_client.get("/api/v1/saved-homes", headers=headers)
    assert res.json() == []

    # Second delete returns 404
    res = await async_client.delete(f"/api/v1/saved-homes/{seed['listing_id']}", headers=headers)
    assert res.status_code == 404


async def test_saved_homes_tenant_and_user_isolation(async_client, seed_test_users):
    """User in another workspace/account cannot read, modify, or delete another's saves."""
    seed = await _create_seed_listing(seed_test_users["owner"]["user"].id)
    user1_token = seed_test_users["owner"]["token"]
    user1_ws = seed_test_users["workspace_id"]

    # Save listing under user1
    await async_client.post(
        f"/api/v1/saved-homes/{seed['listing_id']}",
        json={"notes": "User 1 secret notes"},
        headers={"Authorization": f"Bearer {user1_token}", "X-Workspace-Id": user1_ws},
    )

    # Create user 2 with separate workspace
    async with TestSessionLocal() as session:
        user2 = User(
            email="foreignbuyer@teyrano.example",
            name="Foreign Buyer",
            password_hash=get_password_hash("Password123!"),
        )
        session.add(user2)
        await session.flush()
        ws2 = Workspace(name="Foreign Workspace", owner_id=user2.id)
        session.add(ws2)
        await session.flush()
        session.add(Membership(workspace_id=ws2.id, user_id=user2.id, role=RoleEnum.OWNER))
        await session.commit()
        user2_token = create_access_token(user2.id)
        user2_ws = ws2.id

    user2_headers = {"Authorization": f"Bearer {user2_token}", "X-Workspace-Id": user2_ws}

    # User 2 sees empty saved homes
    res = await async_client.get("/api/v1/saved-homes", headers=user2_headers)
    assert res.status_code == 200
    assert res.json() == []

    # User 2 status check is false
    res = await async_client.get(f"/api/v1/saved-homes/{seed['listing_id']}/status", headers=user2_headers)
    assert res.json()["is_saved"] is False

    # User 2 cannot unsave user 1's save
    res = await async_client.delete(f"/api/v1/saved-homes/{seed['listing_id']}", headers=user2_headers)
    assert res.status_code == 404

    # User 2 cannot update notes on user 1's save
    res = await async_client.patch(
        f"/api/v1/saved-homes/{seed['listing_id']}/notes",
        json={"notes": "Hacked note"},
        headers=user2_headers,
    )
    assert res.status_code == 404


async def test_save_nonexistent_listing_returns_404(async_client, seed_test_users):
    token = seed_test_users["owner"]["token"]
    ws_id = seed_test_users["workspace_id"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    res = await async_client.post("/api/v1/saved-homes/00000000-0000-0000-0000-000000000000", headers=headers)
    assert res.status_code == 404


async def test_audit_event_logged_on_save_and_unsave(async_client, seed_test_users):
    seed = await _create_seed_listing(seed_test_users["owner"]["user"].id)
    token = seed_test_users["owner"]["token"]
    ws_id = seed_test_users["workspace_id"]
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    # Save
    await async_client.post(
        f"/api/v1/saved-homes/{seed['listing_id']}",
        headers=headers,
    )

    # Delete
    await async_client.delete(
        f"/api/v1/saved-homes/{seed['listing_id']}",
        headers=headers,
    )

    # Check audit log
    async with TestSessionLocal() as session:
        logs = (await session.execute(
            select(AuditLog).where(AuditLog.user_id == seed_test_users["owner"]["user"].id)
        )).scalars().all()
        actions = [log.action for log in logs]
        assert "saved_home.created" in actions
        assert "saved_home.deleted" in actions
