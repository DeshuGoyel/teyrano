import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_tourism_permit_desk(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-tour",
            email="buyer-tour@example.com",
            name="Buyer Tour",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-tour",
            email="seller-tour@example.com",
            name="Seller Tour",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-tour",
            email="stranger-tour@example.com",
            name="Stranger Tour",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-tour-1", name="Tourism WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-tour-1",
            owner_id=seller.id,
            title="Holiday Apartment Goapl 2C",
            property_type=PropertyType.APARTMENT,
            city="Goa",
            country_code="IN",
        )
        session.add(prop)

        listing = Listing(
            id="list-tour-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=18000000,
            currency="INR",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-tour-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            agreed_price=18000000,
            currency="INR",
            current_stage=DealStage.REGISTRATION,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    seller_token = create_access_token(seller.id)
    stranger_token = create_access_token(stranger.id)
    url = f"/api/v1/deals/rooms/{room.id}/tourism-permit"

    # 1. Stranger rejected
    res = await async_client.get(url, headers={"Authorization": f"Bearer {stranger_token}"})
    assert res.status_code == 403

    # 2. Buyer initializes the desk — empty record with disclaimer
    res = await async_client.get(url, headers={"Authorization": f"Bearer {buyer_token}"})
    assert res.status_code == 200
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["compliance_status"] == "not_started"
    assert "disclaimer" in data and "not a permit issuer" in data["disclaimer"]

    # 3. A fee amount without a citation is rejected (no invented numbers)
    res = await async_client.patch(
        url,
        headers={"Authorization": f"Bearer {seller_token}"},
        json={"tourism_fee_amount": "25000", "tourism_fee_currency": "INR"},
    )
    assert res.status_code == 422

    # 4. With a citation it is accepted
    res = await async_client.patch(
        url,
        headers={"Authorization": f"Bearer {seller_token}"},
        json={
            "compliance_status": "applied",
            "permit_number": "GA-HTL-2026-0044",
            "operator_name": "Coastal Stays Pvt Ltd",
            "tourism_fee_amount": "25000",
            "tourism_fee_currency": "INR",
            "fee_source_citation": "Goa DTW holiday-home registration fee schedule, retrieved 2026-11-23",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["compliance_status"] == "applied"
    assert data["permit_number"] == "GA-HTL-2026-0044"
    assert data["fee_source_citation"] is not None

    # 5. Invalid status rejected
    res = await async_client.patch(
        url,
        headers={"Authorization": f"Bearer {seller_token}"},
        json={"compliance_status": "approved-by-us"},
    )
    assert res.status_code == 422
