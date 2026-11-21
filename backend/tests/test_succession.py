"""Slice S49: Estate Succession & Will Registration Desk Test Suite"""
import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_estate_succession_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-succ",
            email="buyer-succ@example.com",
            name="Buyer Succession",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-succ",
            email="seller-succ@example.com",
            name="Seller Succession",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-succ",
            email="stranger-succ@example.com",
            name="Stranger Succession",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-succ-1", name="Succession WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-succ-1",
            owner_id=seller.id,
            title="Palm Jumeirah Signature Villa",
            property_type=PropertyType.VILLA,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-succ-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=25000000,
            currency="AED",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-succ-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            current_stage=DealStage.POSSESSION,
            agreed_price=25000000,
            currency="AED",
            is_active=True,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    stranger_token = create_access_token(stranger.id)

    # 1. Stranger is refused 403 Forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/succession",
        headers={"Authorization": f"Bearer {stranger_token}"},
    )
    assert res.status_code == 403, res.text

    # 2. Buyer initializes or retrieves succession record
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/succession",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["status"] == "draft"
    assert data["jurisdiction"] == "AE_DIFC"
    assert data["registry_authority"] == "DIFC Wills Service Centre"
    assert "statutory_disclaimer" in data
    assert "technology recordkeeping" in data["statutory_disclaimer"]

    # 3. Buyer updates will registration and beneficiary details
    update_payload = {
        "status": "registered_with_authority",
        "jurisdiction": "AE_DIFC",
        "registry_authority": "DIFC Wills Service Centre",
        "will_registration_ref": "DIFC-WSC-2026-9812",
        "registration_date": "2026-11-20",
        "primary_beneficiary_name": "Priya Sharma",
        "primary_beneficiary_relationship": "Spouse",
        "primary_beneficiary_allocation_pct": 75.0,
        "contingent_beneficiary_name": "Aarav Sharma",
        "contingent_beneficiary_allocation_pct": 25.0,
        "executor_name": "Emirates Legal Custody Partners LLP",
        "executor_contact": "probate@emirateslegal.ae",
        "custody_location": "DIFC Registered Digital Vault & Physical Registry Box 44",
        "witness_count": 2,
        "is_notarized": True,
        "notes": "Will prepared under DIFC Non-Muslim Wills Rules 2019.",
    }
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/succession",
        json=update_payload,
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    updated = res.json()
    assert updated["status"] == "registered_with_authority"
    assert updated["will_registration_ref"] == "DIFC-WSC-2026-9812"
    assert updated["primary_beneficiary_name"] == "Priya Sharma"
    assert updated["primary_beneficiary_allocation_pct"] == 75.0
    assert updated["contingent_beneficiary_name"] == "Aarav Sharma"
    assert updated["contingent_beneficiary_allocation_pct"] == 25.0
    assert updated["executor_name"] == "Emirates Legal Custody Partners LLP"
    assert updated["witness_count"] == 2
    assert updated["is_notarized"] is True
