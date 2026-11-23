import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_s71_s75_s76_complete_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-s71",
            email="buyer-s71@example.com",
            name="Buyer NocPoaPartition",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-s71",
            email="seller-s71@example.com",
            name="Seller NocPoaPartition",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-s71",
            email="stranger-s71@example.com",
            name="Stranger S71",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-s71-1", name="NOC & Partition WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-s71-1",
            owner_id=seller.id,
            title="Emaar Beachfront Luxury Residence",
            property_type=PropertyType.APARTMENT,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-s71-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=850000.0,
            currency="USD",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-s71-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            current_stage=DealStage.REGISTRATION,
            agreed_price=850000.0,
            currency="USD",
            is_active=True,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    stranger_token = create_access_token(stranger.id)
    buyer_headers = {"Authorization": f"Bearer {buyer_token}"}
    stranger_headers = {"Authorization": f"Bearer {stranger_token}"}

    # =========================================================================
    # S71: Secondary Market Developer Resale NOC & Clearance Desk
    # =========================================================================
    res_noc = await async_client.get(f"/api/v1/deals/rooms/{room.id}/resale-noc", headers=buyer_headers)
    assert res_noc.status_code == 200, res_noc.text
    noc_data = res_noc.json()
    assert noc_data["deal_room_id"] == room.id
    assert noc_data["developer_name"] == "Emaar Properties PJSC"
    assert "Teyrano is a technology platform" in noc_data["statutory_disclaimer"]

    # Stranger check
    res_stranger_noc = await async_client.get(f"/api/v1/deals/rooms/{room.id}/resale-noc", headers=stranger_headers)
    assert res_stranger_noc.status_code == 403

    # Update NOC record
    update_noc_payload = {
        "noc_application_number": "NOC-EMAAR-2026-9988",
        "service_charge_cleared": True,
        "outstanding_service_charges_usd": 0.0,
        "transfer_trustee_office": "Dubai Land Department Trustee Al Barsha",
        "transfer_appointment_date": "2026-12-02",
        "status": "noc_issued",
        "notes": "Emaar NOC issued with zero pending service charges.",
    }
    res_patch_noc = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/resale-noc/status",
        headers=buyer_headers,
        json=update_noc_payload,
    )
    assert res_patch_noc.status_code == 200
    patched_noc = res_patch_noc.json()
    assert patched_noc["noc_application_number"] == "NOC-EMAAR-2026-9988"
    assert patched_noc["status"] == "noc_issued"
    assert patched_noc["transfer_trustee_office"] == "Dubai Land Department Trustee Al Barsha"

    # =========================================================================
    # S75: Overseas Power of Attorney Revocation & Registry Cancellation Desk
    # =========================================================================
    res_poa = await async_client.get(f"/api/v1/deals/rooms/{room.id}/poa-revocation", headers=buyer_headers)
    assert res_poa.status_code == 200, res_poa.text
    poa_data = res_poa.json()
    assert poa_data["deal_room_id"] == room.id
    assert poa_data["original_poa_registration_number"] == "POA-2026-DXB-9912"
    assert "NEVER holds customer funds" in poa_data["statutory_disclaimer"]

    # Stranger check
    res_stranger_poa = await async_client.get(f"/api/v1/deals/rooms/{room.id}/poa-revocation", headers=stranger_headers)
    assert res_stranger_poa.status_code == 403

    # Update PoA revocation status
    update_poa_payload = {
        "notary_revocation_ref": "NOT-REV-2026-99100",
        "mofa_cancellation_number": "MOFA-CAN-DXB-55441",
        "registry_notice_served": True,
        "status": "fully_cancelled",
        "effective_date": "2026-11-23",
        "notes": "Deed of revocation executed and confirmed with Dubai Land Department.",
    }
    res_patch_poa = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/poa-revocation/status",
        headers=buyer_headers,
        json=update_poa_payload,
    )
    assert res_patch_poa.status_code == 200
    patched_poa = res_patch_poa.json()
    assert patched_poa["status"] == "fully_cancelled"
    assert patched_poa["mofa_cancellation_number"] == "MOFA-CAN-DXB-55441"
    assert patched_poa["registry_notice_served"] is True

    # =========================================================================
    # S76: Cross-Border Joint Ownership Partition & Separation Desk
    # =========================================================================
    res_part = await async_client.get(f"/api/v1/deals/rooms/{room.id}/ownership-partition", headers=buyer_headers)
    assert res_part.status_code == 200, res_part.text
    part_data = res_part.json()
    assert part_data["deal_room_id"] == room.id
    assert part_data["ownership_structure"] == "tenancy_in_common"
    assert "Teyrano is a technology platform" in part_data["statutory_disclaimer"]

    # Stranger check
    res_stranger_part = await async_client.get(f"/api/v1/deals/rooms/{room.id}/ownership-partition", headers=stranger_headers)
    assert res_stranger_part.status_code == 403

    # Update Partition record
    update_part_payload = {
        "partition_type": "partner_buyout",
        "agreed_buyout_valuation_usd": 500000.0,
        "buyout_escrow_deposit_usd": 50000.0,
        "exit_party_name": "Sanjay Verma",
        "settlement_agreement_ref": "SETTLE-DXB-2026-9901",
        "status": "partition_registered",
        "notes": "Partner buyout settlement executed and registered at Dubai Land Department.",
    }
    res_patch_part = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/ownership-partition/status",
        headers=buyer_headers,
        json=update_part_payload,
    )
    assert res_patch_part.status_code == 200
    patched_part = res_patch_part.json()
    assert patched_part["status"] == "partition_registered"
    assert patched_part["agreed_buyout_valuation_usd"] == 500000.0
    assert patched_part["settlement_agreement_ref"] == "SETTLE-DXB-2026-9901"
