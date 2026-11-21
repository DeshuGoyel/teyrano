import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_closing_signatures_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        # Create users
        buyer = User(
            id="user-buyer-1",
            email="buyer@example.com",
            name="Buyer User",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-1",
            email="seller@example.com",
            name="Seller User",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-1",
            email="stranger@example.com",
            name="Stranger User",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-closing-1", name="Closing WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-closing-1",
            owner_id=seller.id,
            title="Burj Crown Suite",
            property_type=PropertyType.APARTMENT,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-closing-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=2000000,
            currency="AED",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-closing-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            agreed_price=2000000,
            currency="AED",
            current_stage="earnest_money",
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    stranger_token = create_access_token(stranger.id)

    # Stranger should be rejected with 403 Forbidden
    res_forbidden = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/closing-execution",
        headers={"Authorization": f"Bearer {stranger_token}"},
    )
    assert res_forbidden.status_code == 403

    # Buyer should be allowed and receive initialized execution
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/closing-execution",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["status"] == "pending_signatures"
    assert len(data["signers"]) >= 2
    assert "disclaimer" in data

    # Sign closing deed
    sign_res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/closing-execution/sign",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={"signing_method": "uae_pass", "signature_ref": "UAE-PASS-TOKEN-9988"},
    )
    assert sign_res.status_code == 200
    sign_data = sign_res.json()
    buyer_signer = next(s for s in sign_data["signers"] if s["role"] == "buyer")
    assert buyer_signer["status"] == "signed"
    assert buyer_signer["signing_method"] == "uae_pass"

    # Verify e-Stamp duty
    stamp_res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/closing-execution/verify-estamp",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "e_stamp_certificate_no": "IN-MH-10928374-2026",
            "stamp_duty_amount": 100000.0,
            "currency": "AED",
            "e_stamp_challan_ref": "GRAS-CHALLAN-8899",
        },
    )
    assert stamp_res.status_code == 200
    stamp_data = stamp_res.json()
    assert stamp_data["e_stamp_certificate_no"] == "IN-MH-10928374-2026"
    assert stamp_data["e_stamp_challan_ref"] == "GRAS-CHALLAN-8899"
    assert stamp_data["e_stamp_verified_at"] is not None

    # Attest notary session
    notary_res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/closing-execution/attest-notary",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "notary_session_id": "RON-SESSION-776655",
            "notary_name": "Advocate Ramesh Kulkarni, Notary Public",
            "notary_license_no": "NOTARY-MAH-2018-098",
            "notary_status": "attested",
        },
    )
    assert notary_res.status_code == 200
    notary_data = notary_res.json()
    assert notary_data["notary_session_id"] == "RON-SESSION-776655"
    assert notary_data["notary_status"] == "attested"
    assert notary_data["notary_attested_at"] is not None
