"""Tests for Licensed Conveyancing & Title Search Coordination Desk."""
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

BASE = "/api/v1/auth"
PROPERTIES = "/api/v1/properties"
VERIFICATIONS = "/api/v1/verifications"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(
        f"{BASE}/register",
        json={
            "email": email,
            "name": "Conveyance User",
            "password": PW,
            "accepted_terms": True,
            "accepted_privacy_notice": True,
        },
    )
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _mk_property(client: AsyncClient, headers: dict, country="IN"):
    prop = await client.post(f"{PROPERTIES}/", headers=headers, json={
        "title": "Bandra West Penthouse",
        "address_line1": "14 Carter Road",
        "city": "Mumbai",
        "state_province": "Maharashtra",
        "postal_code": "400050",
        "country_code": country,
        "property_type": "apartment",
        "bedrooms": 3,
    })
    assert prop.status_code == 201, prop.text
    return prop.json()["id"]


async def test_create_and_list_conveyance_request(async_client: AsyncClient):
    hdr = await _register(async_client, "buyer_conveyance@teyrano.example")
    prop_id = await _mk_property(async_client, hdr, "IN")

    # 1. Create standard title search request
    res = await async_client.post(
        f"{VERIFICATIONS}/conveyance-requests",
        headers=hdr,
        json={
            "property_id": prop_id,
            "service_type": "title_search",
            "urgency": "standard",
            "notes": "Verify 30-year search on Carter road registry",
        },
    )
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["service_type"] == "title_search"
    assert data["fee_amount"] == 9500.0
    assert data["currency"] == "INR"
    assert data["status"] == "requested"
    assert "CNV-" in data["partner_reference"]
    assert "Teyrano coordinates with licensed conveyancers" in data["disclaimer"]

    # 2. List conveyance requests
    res_list = await async_client.get(f"{VERIFICATIONS}/conveyance-requests", headers=hdr)
    assert res_list.status_code == 200, res_list.text
    items = res_list.json()
    assert len(items) >= 1
    assert any(i["id"] == data["id"] for i in items)


async def test_priority_conveyance_fee_surge(async_client: AsyncClient):
    hdr = await _register(async_client, "priority_buyer@teyrano.example")
    prop_id = await _mk_property(async_client, hdr, "AE")

    res = await async_client.post(
        f"{VERIFICATIONS}/conveyance-requests",
        headers=hdr,
        json={
            "property_id": prop_id,
            "service_type": "sale_agreement_drafting",
            "urgency": "priority",
            "notes": "Fast-track DLD Form F",
        },
    )
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["service_type"] == "sale_agreement_drafting"
    assert data["currency"] == "AED"
    # base 1200 * 1.25 = 1500
    assert data["fee_amount"] == 1500.0


async def test_conveyance_property_not_found(async_client: AsyncClient):
    hdr = await _register(async_client, "nonexistent_buyer@teyrano.example")
    res = await async_client.post(
        f"{VERIFICATIONS}/conveyance-requests",
        headers=hdr,
        json={
            "property_id": "00000000-0000-0000-0000-000000000000",
            "service_type": "title_search",
        },
    )
    assert res.status_code == 404
