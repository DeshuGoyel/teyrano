import pytest
from httpx import AsyncClient
from app.models.models import User
from app.models.property import Property, Listing, ListingStatus, ListingType
from app.core.security import create_access_token, get_password_hash
from app.core.database import get_db


@pytest.mark.asyncio
async def test_listing_crud_admin_and_owner(async_client: AsyncClient, seed_test_users):
    owner_info = seed_test_users["owner"]
    owner_user = owner_info["user"]
    owner_token = owner_info["token"]

    # Create admin user
    from tests.conftest import TestSessionLocal
    async with TestSessionLocal() as session:
        admin_user = User(
            email="platform_admin@teyrano.example",
            name="Super Admin",
            password_hash=get_password_hash("AdminPass123!"),
            is_admin=True,
        )
        session.add(admin_user)
        await session.commit()
        await session.refresh(admin_user)
        admin_token = create_access_token(admin_user.id)

    # 1. Create property via API as owner
    prop_resp = await async_client.post(
        "/api/v1/properties/",
        headers={"Authorization": f"Bearer {owner_token}"},
        json={
            "title": "Test Penthouse Suite",
            "address_line1": "123 Test Boulevard",
            "city": "Dubai",
            "state_province": "Dubai",
            "postal_code": "00000",
            "country_code": "AE",
            "property_type": "penthouse",
            "bedrooms": 3,
            "bathrooms": 3,
            "carpet_area_sqft": 2200,
        },
    )
    assert prop_resp.status_code == 201
    prop_data = prop_resp.json()
    prop_id = prop_data["id"]

    # 2. Create listing via API as owner
    listing_resp = await async_client.post(
        "/api/v1/listings/",
        headers={"Authorization": f"Bearer {owner_token}"},
        json={
            "property_id": prop_id,
            "listing_type": "sale",
            "asking_price": 3500000.0,
            "currency": "AED",
            "is_negotiable": True,
        },
    )
    assert listing_resp.status_code == 201
    listing_data = listing_resp.json()
    listing_id = listing_data["id"]

    # 3. Update listing as owner
    update_resp = await async_client.put(
        f"/api/v1/listings/{listing_id}",
        headers={"Authorization": f"Bearer {owner_token}"},
        json={"asking_price": 3400000.0, "currency": "AED"},
    )
    assert update_resp.status_code == 200
    assert update_resp.json()["asking_price"] == 3400000.0

    # 4. Update listing as admin
    admin_update_resp = await async_client.put(
        f"/api/v1/listings/{listing_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"asking_price": 3300000.0, "currency": "AED"},
    )
    assert admin_update_resp.status_code == 200
    assert admin_update_resp.json()["asking_price"] == 3300000.0

    # 5. Admin can delete listing
    del_resp = await async_client.delete(
        f"/api/v1/listings/{listing_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert del_resp.status_code == 204

    # 6. Verify listing is gone
    get_resp = await async_client.get(
        f"/api/v1/listings/{listing_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert get_resp.status_code == 404
