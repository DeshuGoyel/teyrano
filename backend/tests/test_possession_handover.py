import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_possession_handover_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        # Create users
        buyer = User(
            id="user-buyer-poss",
            email="buyer-poss@example.com",
            name="Buyer Poss",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-poss",
            email="seller-poss@example.com",
            name="Seller Poss",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-poss",
            email="stranger-poss@example.com",
            name="Stranger Poss",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-poss-1", name="Possession WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-poss-1",
            owner_id=seller.id,
            title="Palm Views Villa 4B",
            property_type=PropertyType.VILLA,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-poss-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=4500000,
            currency="AED",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-poss-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            agreed_price=4500000,
            currency="AED",
            current_stage=DealStage.REGISTRATION,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    seller_token = create_access_token(seller.id)
    stranger_token = create_access_token(stranger.id)

    # 1. Stranger is rejected with 403 Forbidden
    res_forbidden = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/possession-handover",
        headers={"Authorization": f"Bearer {stranger_token}"},
    )
    assert res_forbidden.status_code == 403

    # 2. Buyer initializes handover
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/possession-handover",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["status"] == "scheduled"
    assert data["keys_released_by_seller"] is False
    assert data["keys_acknowledged_by_buyer"] is False
    assert data["handover_token"].startswith("POSS-")
    assert "disclaimer" in data

    # 3. Add a snag item
    snag_res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/possession-handover/snags",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "title": "Minor paint scuff near dining patio door",
            "area_name": "Dining Room",
            "severity": "minor",
            "photo_url": "https://images.unsplash.com/photo-scuff-1",
        },
    )
    assert snag_res.status_code == 200
    snag_data = snag_res.json()
    assert snag_data["snag_count"] == 1
    assert snag_data["status"] == "inspected"
    assert len(snag_data["snags"]) == 1
    snag_id = snag_data["snags"][0]["id"]
    assert snag_data["snags"][0]["title"] == "Minor paint scuff near dining patio door"
    assert snag_data["snags"][0]["status"] == "open"

    # 4. Rectify snag item
    update_res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/possession-handover/snags/{snag_id}",
        headers={"Authorization": f"Bearer {seller_token}"},
        json={
            "status": "rectified",
            "resolution_note": "Repainted and touched up by maintenance contractor on Nov 21.",
        },
    )
    assert update_res.status_code == 200
    update_data = update_res.json()
    assert update_data["snags_resolved_count"] == 1
    assert update_data["status"] == "snags_resolved"
    assert update_data["snags"][0]["status"] == "rectified"

    # 5. Record utility meter readings
    meter_res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/possession-handover/meter-readings",
        headers={"Authorization": f"Bearer {seller_token}"},
        json={
            "electricity_meter_reading": "DEWA-E-9048123 (Reading: 48,210 kWh)",
            "water_meter_reading": "DEWA-W-1029384 (Reading: 3,142 m3)",
            "gas_meter_reading": "CENTRAL-LPG-09 (Reading: 890 m3)",
            "utility_noc_status": "cleared",
            "utility_noc_ref": "DEWA-FINAL-NOC-2026-8812",
        },
    )
    assert meter_res.status_code == 200
    meter_data = meter_res.json()
    assert meter_data["utility_noc_status"] == "cleared"
    assert meter_data["utility_noc_ref"] == "DEWA-FINAL-NOC-2026-8812"
    assert meter_data["utility_cleared_at"] is not None

    # 6. Key Handover: Buyer tries seller_release -> 403 Forbidden
    err_release = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/possession-handover/acknowledge-keys",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={"action": "seller_release"},
    )
    assert err_release.status_code == 403

    # Seller releases keys -> 200 OK
    rel_res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/possession-handover/acknowledge-keys",
        headers={"Authorization": f"Bearer {seller_token}"},
        json={"action": "seller_release", "handover_token": "KEY-BOX-LOCKER-4491"},
    )
    assert rel_res.status_code == 200
    rel_data = rel_res.json()
    assert rel_data["keys_released_by_seller"] is True
    assert rel_data["keys_released_at"] is not None
    assert rel_data["handover_token"] == "KEY-BOX-LOCKER-4491"
    assert rel_data["status"] != "completed"

    # 7. Buyer acknowledges receipt -> 200 OK, transitions to completed
    ack_res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/possession-handover/acknowledge-keys",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={"action": "buyer_acknowledge", "inspection_notes": "All keys and smart access cards verified."},
    )
    assert ack_res.status_code == 200
    ack_data = ack_res.json()
    assert ack_data["keys_acknowledged_by_buyer"] is True
    assert ack_data["keys_acknowledged_at"] is not None
    assert ack_data["status"] == "completed"
    assert ack_data["inspection_notes"] == "All keys and smart access cards verified."
