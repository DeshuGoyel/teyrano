import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_s72_s73_s74_complete_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-s72",
            email="buyer-s72@example.com",
            name="Buyer WillTenancyTRC",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-s72",
            email="seller-s72@example.com",
            name="Seller WillTenancyTRC",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-s72",
            email="stranger-s72@example.com",
            name="Stranger S72",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-s72-1", name="Global Desk WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-s72-1",
            owner_id=seller.id,
            title="Downtown Dubai Luxury Penthouse",
            property_type=PropertyType.APARTMENT,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-s72-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=950000.0,
            currency="USD",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-s72-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            agreed_price=950000.0,
            currency="USD",
            current_stage=DealStage.REGISTRATION,
            is_active=True,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    stranger_token = create_access_token(stranger.id)
    buyer_headers = {"Authorization": f"Bearer {buyer_token}"}
    stranger_headers = {"Authorization": f"Bearer {stranger_token}"}

    # =========================================================================
    # S72: Cross-Border Inheritance & Succession Will Desk
    # =========================================================================
    # 1. Fetch initial will record
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/succession-will",
        headers=buyer_headers,
    )
    assert res.status_code == 200, res.text
    will_data = res.json()
    assert will_data["deal_room_id"] == room.id
    assert will_data["jurisdiction"] == "ae_difc"
    assert will_data["status"] == "registered"
    assert "Teyrano is a technology platform" in will_data["statutory_disclaimer"]

    # 2. Update will record
    patch_res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/succession-will/status",
        headers=buyer_headers,
        json={
            "will_registration_number": "DIFC-PROBATE-2026-9901",
            "executor_name": "Baker McKenzie Senior Partner",
            "status": "probate_filed",
            "notarized": True,
        },
    )
    assert patch_res.status_code == 200, patch_res.text
    updated_will = patch_res.json()
    assert updated_will["will_registration_number"] == "DIFC-PROBATE-2026-9901"
    assert updated_will["status"] == "probate_filed"
    assert updated_will["notarized"] is True

    # 3. Access control: stranger gets 403
    forbidden_will = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/succession-will",
        headers=stranger_headers,
    )
    assert forbidden_will.status_code == 403

    # =========================================================================
    # S73: Tenant Management & Smart Rent Ledger Desk
    # =========================================================================
    # 1. Fetch initial tenancy record
    res_tenancy = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/tenancy-lease",
        headers=buyer_headers,
    )
    assert res_tenancy.status_code == 200, res_tenancy.text
    tenancy_data = res_tenancy.json()
    assert tenancy_data["deal_room_id"] == room.id
    assert tenancy_data["annual_rent_usd"] == 42000.0
    assert tenancy_data["rent_collection_status"] == "active"
    assert "Ejari registrations" in tenancy_data["statutory_disclaimer"]

    # 2. Update tenancy lease details
    patch_tenancy = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/tenancy-lease/status",
        headers=buyer_headers,
        json={
            "ejari_certificate_number": "EJARI-2027-DXB-9988",
            "annual_rent_usd": 45000.0,
            "smart_cheques_count": 4,
            "rent_collection_status": "active",
        },
    )
    assert patch_tenancy.status_code == 200, patch_tenancy.text
    updated_tenancy = patch_tenancy.json()
    assert updated_tenancy["ejari_certificate_number"] == "EJARI-2027-DXB-9988"
    assert updated_tenancy["annual_rent_usd"] == 45000.0

    # 3. Access control: stranger gets 403
    forbidden_tenancy = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/tenancy-lease",
        headers=stranger_headers,
    )
    assert forbidden_tenancy.status_code == 403

    # =========================================================================
    # S74: Cross-Border Dual Tax Residency Certificate (TRC) & DTAA Relief Desk
    # =========================================================================
    # 1. Fetch initial TRC record
    res_trc = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/tax-residency",
        headers=buyer_headers,
    )
    assert res_trc.status_code == 200, res_trc.text
    trc_data = res_trc.json()
    assert trc_data["deal_room_id"] == room.id
    assert trc_data["target_tax_country"] == "AE"
    assert trc_data["form_10f_status"] == "verified"
    assert trc_data["status"] == "approved"
    assert "Tax Residency Certificate" in trc_data["statutory_disclaimer"]

    # 2. Update TRC filing
    patch_trc = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/tax-residency/status",
        headers=buyer_headers,
        json={
            "trc_certificate_number": "TRC-FTA-2026-99001",
            "form_10f_filing_number": "ACK-10F-ITD-88221",
            "net_tax_saved_usd": 35000.0,
            "status": "approved",
        },
    )
    assert patch_trc.status_code == 200, patch_trc.text
    updated_trc = patch_trc.json()
    assert updated_trc["trc_certificate_number"] == "TRC-FTA-2026-99001"
    assert updated_trc["net_tax_saved_usd"] == 35000.0

    # 3. Access control: stranger gets 403
    forbidden_trc = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/tax-residency",
        headers=stranger_headers,
    )
    assert forbidden_trc.status_code == 403
