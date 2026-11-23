import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_asset_management_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-asset",
            email="buyer-asset@example.com",
            name="Buyer Asset",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-asset",
            email="seller-asset@example.com",
            name="Seller Asset",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-asset",
            email="stranger-asset@example.com",
            name="Stranger Asset",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-asset-1", name="Asset WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-asset-1",
            owner_id=seller.id,
            title="Dubai Marina Horizon Apt 14A",
            property_type=PropertyType.APARTMENT,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-asset-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=2000000,
            currency="AED",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-asset-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            agreed_price=2000000,
            currency="AED",
            current_stage=DealStage.POSSESSION,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    seller_token = create_access_token(seller.id)
    stranger_token = create_access_token(stranger.id)

    # 1. Stranger is rejected with 403 Forbidden
    res_forbidden = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/asset-management",
        headers={"Authorization": f"Bearer {stranger_token}"},
    )
    assert res_forbidden.status_code == 403

    # 2. Buyer initializes asset management record
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/asset-management",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["lease_status"] == "vacant"
    assert data["annual_rent"] == 0.0
    assert data["gross_yield_pct"] == 0.0
    assert "disclaimer" in data

    # 3. Update asset record with tenancy details and expenses
    update_res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/asset-management",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "lease_status": "active_lease",
            "tenant_name": "Sarah Jenkins",
            "tenant_email": "sarah.j@example.com",
            "annual_rent": 160000.0,
            "security_deposit_amount": 15000.0,
            "security_deposit_status": "held_in_escrow",
            "registration_authority_ref": "EJARI-2026-90812",
            "annual_hoa_maintenance": 18000.0,
            "annual_property_insurance": 2000.0,
            "property_management_fee": 8000.0,
            "withholding_tax_pct": 0.0,
            "notes": "Premium corporate tenant on 1-year renewable contract.",
        },
    )
    assert update_res.status_code == 200
    updated_data = update_res.json()
    assert updated_data["lease_status"] == "active_lease"
    assert updated_data["tenant_name"] == "Sarah Jenkins"
    assert updated_data["registration_authority_ref"] == "EJARI-2026-90812"
    assert updated_data["annual_rent"] == 160000.0
    assert updated_data["gross_yield_pct"] == 8.0
    assert updated_data["net_annual_income"] == 132000.0
    assert updated_data["net_yield_pct"] == 6.6

    # 4. Compute yield projection endpoint
    calc_res = await async_client.post(
        "/api/v1/deals/rooms/asset-management/compute-yield",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "acquisition_price": 10000000.0,
            "annual_rent": 600000.0,
            "annual_hoa_maintenance": 60000.0,
            "annual_property_insurance": 10000.0,
            "property_management_fee": 30000.0,
            "withholding_tax_pct": 31.2,
            "currency": "INR",
        },
    )
    assert calc_res.status_code == 200
    calc_data = calc_res.json()
    assert calc_data["gross_yield_pct"] == 6.0
    assert calc_data["total_operating_expenses"] == 100000.0
    assert calc_data["withholding_tax_amount"] == 187200.0
    assert calc_data["net_annual_income"] == 312800.0
    assert calc_data["net_yield_pct"] == 3.13
    assert "Section 195" in calc_data["tax_rule_notice"]
