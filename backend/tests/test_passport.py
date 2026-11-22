"""Slice S50: Cross-Border Digital Property Passport & Master Transaction Dossier Test Suite"""
import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_digital_property_passport_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-pass",
            email="buyer-pass@example.com",
            name="Buyer Passport",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-pass",
            email="seller-pass@example.com",
            name="Seller Passport",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-pass",
            email="stranger-pass@example.com",
            name="Stranger Passport",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-pass-1", name="Passport WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-pass-1",
            owner_id=seller.id,
            title="Downtown Dubai High-Floor Sky Residence",
            property_type=PropertyType.APARTMENT,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-pass-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=3500000,
            currency="AED",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-pass-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            current_stage=DealStage.COMPLETED,
            agreed_price=3450000,
            currency="AED",
            is_active=True,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    stranger_token = create_access_token(stranger.id)

    # 1. Stranger access denied with 403 Forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/passport",
        headers={"Authorization": f"Bearer {stranger_token}"},
    )
    assert res.status_code == 403, res.text

    # 2. Buyer initializes or retrieves passport record
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/passport",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["status"] in ["draft", "sealed"]
    assert data["passport_number"].startswith("TEY-PASSPORT-")
    assert len(data["sha256_checksum"]) == 64
    assert len(data["dossier_items"]) >= 6
    assert "statutory_disclaimer" in data
    assert "Official statutory property registration" in data["statutory_disclaimer"]

    # 3. Buyer seals/re-seals the property passport dossier
    seal_payload = {
        "jurisdiction": "AE_DLD",
        "notes": "Full transaction cycle completed: Title verified, e-Stamped deed executed, possession handed over, and rental contract active.",
    }
    res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/passport/generate",
        json=seal_payload,
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    sealed = res.json()
    assert sealed["status"] == "sealed"
    assert sealed["jurisdiction"] == "AE_DLD"
    assert sealed["sealed_at"] is not None
    assert len(sealed["sha256_checksum"]) == 64
    passport_num = sealed["passport_number"]
    checksum = sealed["sha256_checksum"]

    # 4. Public verification endpoint by passport number
    res = await async_client.get(f"/api/v1/passport/verify/{passport_num}")
    assert res.status_code == 200, res.text
    verify_data = res.json()
    assert verify_data["is_valid"] is True
    assert verify_data["passport_number"] == passport_num
    assert verify_data["sha256_checksum"] == checksum
    assert len(verify_data["dossier_items"]) >= 6
    assert verify_data["property_title"] == "Downtown Dubai High-Floor Sky Residence"
    assert verify_data["city"] == "Dubai"
    assert verify_data["country_code"] == "AE"
    assert "statutory_disclaimer" in verify_data

    # 5. Public verification endpoint by checksum
    res = await async_client.get(f"/api/v1/passport/verify/{checksum}")
    assert res.status_code == 200, res.text
    verify_checksum = res.json()
    assert verify_checksum["is_valid"] is True
    assert verify_checksum["passport_number"] == passport_num

    # 6. Public verification for non-existent passport
    res = await async_client.get("/api/v1/passport/verify/NON-EXISTENT-PASSPORT")
    assert res.status_code == 200, res.text
    invalid_data = res.json()
    assert invalid_data["is_valid"] is False
    assert invalid_data["dossier_items"] == []
