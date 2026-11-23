"""Test Suite for Slice S57 (Title Anomaly Detector), Slice S58 (Currency Hedging), and Slice S59 (Municipal Tenancy Registration)."""
import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_s57_s58_s59_complete_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-s57",
            email="buyer-s57@example.com",
            name="Buyer TitleHedging",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-s57",
            email="seller-s57@example.com",
            name="Seller TitleHedging",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-s57",
            email="stranger-s57@example.com",
            name="Stranger S57",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-s57-1", name="CrossBorder Title WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-s57-1",
            owner_id=seller.id,
            title="Bangalore Luxury Penthouse",
            property_type=PropertyType.APARTMENT,
            city="Bangalore",
            country_code="IN",
        )
        session.add(prop)

        listing = Listing(
            id="list-s57-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=25000000,
            currency="INR",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-s57-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            current_stage=DealStage.REGISTRATION,
            agreed_price=24000000,
            currency="INR",
            escrow_partner="Standard Chartered Escrow Trust",
            escrow_reference="ESC-STC-2026-9021",
            is_active=True,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    buyer_headers = {"Authorization": f"Bearer {buyer_token}"}

    stranger_token = create_access_token(stranger.id)
    stranger_headers = {"Authorization": f"Bearer {stranger_token}"}

    # ==========================================
    # SLICE S57: Title Encumbrance Anomaly Detector
    # ==========================================
    # 1. GET initial report
    resp = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/title-anomaly-report",
        headers=buyer_headers,
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["deal_room_id"] == room.id
    assert data["property_id"] == room.listing_id
    assert "Teyrano provides algorithmic OCR clause extraction" in data["statutory_disclaimer"]

    # 2. Trigger scan
    resp = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/title-anomaly-report/scan",
        headers=buyer_headers,
        json={
            "document_reference": "EC-FORM15-KA-BLR-2026-7819",
            "ec_form_type": "EC_FORM_15",
            "search_period_years": 15,
            "notes": "Verified by sub-registrar digital scan",
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["search_period_years"] == 15
    assert data["total_entries_scanned"] > 0
    assert data["status"] == "clean"
    assert data["anomalies_detected_count"] == 0

    # 3. Stranger forbidden
    resp = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/title-anomaly-report",
        headers=stranger_headers,
    )
    assert resp.status_code == 403

    # ==========================================
    # SLICE S58: Currency Hedging & Forward Rate Lock
    # ==========================================
    # 1. GET initial hedging record
    resp = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/currency-hedging",
        headers=buyer_headers,
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["deal_room_id"] == room.id
    assert "Teyrano is a technology platform and NOT a licensed foreign exchange dealer" in data["statutory_disclaimer"]

    # 2. POST quote simulation
    resp = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/currency-hedging/quote",
        headers=buyer_headers,
        json={
            "base_currency": "AED",
            "target_currency": "INR",
            "hedged_amount_base": 500000.0,
            "tenor_days": 90,
            "ad_bank_partner": "Emirates NBD / Standard Chartered AD-Cat-I",
            "notes": "90-day forward lock for property tranche",
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["hedged_amount_base"] == 500000.0
    assert data["tenor_days"] == 90
    assert data["forward_fx_rate"] > 0
    assert data["target_payout_amount"] > 0

    # 3. PATCH lock rate
    resp = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/currency-hedging/lock",
        headers=buyer_headers,
        json={
            "lock_status": "rate_locked",
            "mandate_ref": "FX-FWD-AD1-2026-9912",
            "notes": "Locked with AD-Cat-I bank",
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["lock_status"] == "rate_locked"
    assert data["mandate_ref"] == "FX-FWD-AD1-2026-9912"

    # 4. Stranger forbidden
    resp = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/currency-hedging",
        headers=stranger_headers,
    )
    assert resp.status_code == 403

    # ==========================================
    # SLICE S59: Digital Tenancy & Municipal Registration
    # ==========================================
    # 1. GET initial tenancy record
    resp = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/tenancy-registration",
        headers=buyer_headers,
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["deal_room_id"] == room.id
    assert "Teyrano provides digital contract scaffolding" in data["statutory_disclaimer"]

    # 2. POST create/update tenancy
    resp = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/tenancy-registration/create",
        headers=buyer_headers,
        json={
            "tenant_name": "Aarav Sharma",
            "tenant_national_id_or_passport": "Z1928374A",
            "tenant_email": "aarav.sharma@example.com",
            "tenant_phone": "+971501234567",
            "lease_start_date": "2026-12-01",
            "lease_end_date": "2027-11-30",
            "annual_rent_amount": 120000.0,
            "security_deposit_amount": 10000.0,
            "currency": "AED",
            "ejari_or_municipal_system": "DUBAI_REST_E_EJARI",
            "notes": "Standard unified tenancy contract draft",
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["tenant_name"] == "Aarav Sharma"
    assert data["annual_rent_amount"] == 120000.0
    assert data["security_deposit_amount"] == 10000.0

    # 3. PATCH update status
    resp = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/tenancy-registration/status",
        headers=buyer_headers,
        json={
            "registration_status": "ejari_certificate_issued",
            "deposit_custody_status": "held_in_licensed_deposit_scheme",
            "municipal_contract_number": "EJARI-DXB-2026-881920",
            "certificate_ref": "CERT-EJARI-991280",
            "notes": "Registered successfully",
        },
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["registration_status"] == "ejari_certificate_issued"
    assert data["municipal_contract_number"] == "EJARI-DXB-2026-881920"

    # 4. Stranger forbidden
    resp = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/tenancy-registration",
        headers=stranger_headers,
    )
    assert resp.status_code == 403
