"""Slice S51: Cross-Border Tax Treaty (DTAA) & Foreign Tax Credit Optimizer Test Suite"""
import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_dtaa_relief_and_challan_pack_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-dtaa",
            email="buyer-dtaa@example.com",
            name="Buyer DTAA",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-dtaa",
            email="seller-dtaa@example.com",
            name="Seller DTAA",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-dtaa",
            email="stranger-dtaa@example.com",
            name="Stranger DTAA",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-dtaa-1", name="DTAA WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-dtaa-1",
            owner_id=seller.id,
            title="Bandra West Premium Sea-Facing Penthouse",
            property_type=PropertyType.APARTMENT,
            city="Mumbai",
            country_code="IN",
        )
        session.add(prop)

        listing = Listing(
            id="list-dtaa-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=45000000,
            currency="INR",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-dtaa-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            current_stage=DealStage.REGISTRATION,
            agreed_price=44000000,
            currency="INR",
            is_active=True,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    stranger_token = create_access_token(stranger.id)

    # 1. Stranger access denied (403 Forbidden)
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/dtaa",
        headers={"Authorization": f"Bearer {stranger_token}"},
    )
    assert res.status_code == 403, res.text

    # 2. Buyer initializes or retrieves DTAA relief record
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/dtaa",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["status"] == "draft"
    assert data["property_country"] == "IN"
    assert "treaty_name" in data
    assert "effective_withholding_rate_pct" in data
    assert data["foreign_tax_credit_eligible"] is True
    assert "statutory_disclaimer" in data
    assert "Tax Residency Certificate" in data["statutory_disclaimer"]

    # 3. Buyer updates TRC ref, Form 10F acknowledgement, and challan ref
    update_payload = {
        "status": "trc_verified",
        "trc_reference_no": "TRC-UAE-MOF-2026-88129",
        "trc_valid_until": "2027-12-31",
        "form_10f_acknowledged": True,
        "challan_reference_no": "ITNS-280-TDS-BOM-9921",
        "challan_amount": 4400000.0,
        "challan_date": "2026-11-22",
        "statutory_notes": "TRC verified under Article 13 of India-UAE DTAA. Form 10F submitted on e-filing portal.",
    }
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/dtaa",
        json=update_payload,
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    updated = res.json()
    assert updated["status"] == "trc_verified"
    assert updated["trc_reference_no"] == "TRC-UAE-MOF-2026-88129"
    assert updated["form_10f_acknowledged"] is True
    assert updated["challan_reference_no"] == "ITNS-280-TDS-BOM-9921"
    assert updated["challan_amount"] == 4400000.0

    # 4. Generate statutory Form 15CA/CB challan pack
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/dtaa/challan-pack",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    pack = res.json()
    assert pack["deal_room_id"] == room.id
    assert pack["statutory_form_number"] == "Form 15CA (Part C) & Form 15CB"
    assert len(pack["schedule_fields"]) >= 5
    assert len(pack["udin_validation_checklist"]) >= 4
    assert "TRC-UAE-MOF-2026-88129" in [f["field_value"] for f in pack["schedule_fields"] if f["field_code"] == "15CB_CA_UDIN_REF"][0]
