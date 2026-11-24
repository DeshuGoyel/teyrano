import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_s80_s81_s82_complete_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-s80",
            email="buyer-s80@example.com",
            name="Buyer FreeholdGoldenPoA",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-s80",
            email="seller-s80@example.com",
            name="Seller FreeholdGoldenPoA",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-s80",
            email="stranger-s80@example.com",
            name="Stranger S80",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-s80-1", name="Freehold & Golden Visa WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-s80-1",
            owner_id=seller.id,
            title="Luxury Freehold Penthouse",
            property_type=PropertyType.APARTMENT,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-s80-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=750000.0,
            currency="USD",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-s80-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            current_stage=DealStage.REGISTRATION,
            agreed_price=750000.0,
            currency="USD",
            is_active=True,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    buyer_headers = {"Authorization": f"Bearer {buyer_token}"}
    stranger_token = create_access_token(stranger.id)
    stranger_headers = {"Authorization": f"Bearer {stranger_token}"}

    # =========================================================================
    # 1. S80: Leasehold-to-Freehold Enfranchisement Desk
    # =========================================================================
    # Stranger forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/leasehold-conversion",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    # Buyer get or create
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/leasehold-conversion",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["target_tenure"] == "absolute_freehold"
    assert "Teyrano is a technology platform" in data["statutory_disclaimer"]

    # Buyer update status
    update_payload = {
        "status": "freehold_issued",
        "title_deed_number": "DLD-FH-2026-99120",
        "land_premium_fee_usd": 15000.0,
        "freehold_deed_issued": True,
        "notes": "Title conversion surcharge settled and absolute deed registered.",
    }
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/leasehold-conversion/status",
        headers=buyer_headers,
        json=update_payload,
    )
    assert res.status_code == 200
    updated = res.json()
    assert updated["status"] == "freehold_issued"
    assert updated["title_deed_number"] == "DLD-FH-2026-99120"
    assert updated["land_premium_fee_usd"] == 15000.0
    assert updated["freehold_deed_issued"] is True

    # =========================================================================
    # 2. S81: Golden Visa Real Estate Investment Desk
    # =========================================================================
    # Stranger forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/golden-visa-clearance",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    # Buyer get or create
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/golden-visa-clearance",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["investment_threshold_aed"] == 2000000.0
    assert data["is_eligible"] is True
    assert "GDRFA" in data["statutory_disclaimer"]

    # Buyer update: equity under threshold
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/golden-visa-clearance/status",
        headers=buyer_headers,
        json={"mortgage_equity_paid_aed": 1500000.0, "status": "pre_screening"},
    )
    assert res.status_code == 200
    under_data = res.json()
    assert under_data["is_eligible"] is False

    # Buyer update: equity meets threshold & GDRFA pre-cleared
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/golden-visa-clearance/status",
        headers=buyer_headers,
        json={
            "mortgage_equity_paid_aed": 2200000.0,
            "status": "approved_in_principle",
            "gdrfa_application_number": "GDRFA-2026-88009",
            "medical_insurance_cleared": True,
        },
    )
    assert res.status_code == 200
    cleared_data = res.json()
    assert cleared_data["is_eligible"] is True
    assert cleared_data["status"] == "approved_in_principle"
    assert cleared_data["gdrfa_application_number"] == "GDRFA-2026-88009"

    # =========================================================================
    # 3. S82: Cross-Border Remote PoA & Apostille Desk
    # =========================================================================
    # Stranger forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/remote-poa",
        headers=stranger_headers,
    )
    assert res.status_code == 403

    # Buyer get or create
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/remote-poa",
        headers=buyer_headers,
    )
    assert res.status_code == 200
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["attorney_name"] == "Al Mansoori Legal Consultancy LLC"
    assert "Teyrano is a technology platform" in data["statutory_disclaimer"]

    # Buyer update status
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/remote-poa/status",
        headers=buyer_headers,
        json={
            "status": "mofa_attested",
            "notarization_completed": True,
            "apostille_sticker_number": "MEA-APOSTILLE-2026-559",
            "mofa_digital_stamp_id": "MOFA-EATTEST-2026-118",
        },
    )
    assert res.status_code == 200
    poa_updated = res.json()
    assert poa_updated["status"] == "mofa_attested"
    assert poa_updated["apostille_sticker_number"] == "MEA-APOSTILLE-2026-559"
    assert poa_updated["notarization_completed"] is True

    # =========================================================================
    # 4. Machine Learning: Cross-Border Yield & Appreciation Predictor
    # =========================================================================
    ml_payload = {
        "corridor": "dubai_downtown",
        "area_sqft": 1200.0,
        "bedrooms": 2,
        "bathrooms": 2.0,
        "property_age": 3.0,
        "dist_to_metro_km": 0.4,
        "floor_level": 25,
        "annual_service_charge_usd_per_sqft": 5.0,
    }
    res = await async_client.post(
        "/api/v1/ml/yield/predict",
        headers=buyer_headers,
        json=ml_payload,
    )
    assert res.status_code == 200
    yield_data = res.json()
    assert yield_data["corridor"] == "dubai_downtown"
    assert yield_data["gross_yield_mid_pct"] > 0.0
    assert yield_data["gross_yield_low_pct"] <= yield_data["gross_yield_mid_pct"] <= yield_data["gross_yield_high_pct"]
    assert yield_data["projected_3yr_cagr_pct"] > 0.0
    assert yield_data["net_yield_cap_rate_pct"] > 0.0
    assert "probabilistic econometric estimates" in yield_data["statutory_disclaimer"]
