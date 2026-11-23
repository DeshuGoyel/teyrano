import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_repatriation_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-repat",
            email="buyer-repat@example.com",
            name="Buyer Repat",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-repat",
            email="seller-repat@example.com",
            name="Seller Repat",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-repat",
            email="stranger-repat@example.com",
            name="Stranger Repat",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-repat-1", name="Repat WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-repat-1",
            owner_id=seller.id,
            title="Worli Sea Face Premium Apartment",
            property_type=PropertyType.APARTMENT,
            city="Mumbai",
            country_code="IN",
        )
        session.add(prop)

        listing = Listing(
            id="list-repat-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=45000000,
            currency="INR",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-repat-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            current_stage=DealStage.POSSESSION,
            agreed_price=45000000,
            currency="INR",
            is_active=True,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    stranger_token = create_access_token(stranger.id)

    # 1. Stranger is refused 403 Forbidden
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/repatriation",
        headers={"Authorization": f"Bearer {stranger_token}"},
    )
    assert res.status_code == 403, res.text

    # 2. Buyer initializes or retrieves repatriation record
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/repatriation",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["deal_room_id"] == room.id
    assert data["status"] == "draft"
    assert data["currency"] == "INR"
    assert "Teyrano is a technology platform" in data["disclaimer"]

    # 3. Buyer updates exit valuation (holding period > 24 months -> LTCG)
    patch_payload = {
        "status": "ca_certification_pending",
        "acquisition_date": "2023-01-15",
        "acquisition_cost": 45000000.0,
        "sale_date": "2026-06-15",
        "projected_sale_price": 60000000.0,
        "applicable_tax_rate_pct": 12.5,
        "section_195_tds_pct": 20.0,
        "form_15cb_ca_name": "R. Sharma & Associates, Chartered Accountants",
        "form_15cb_udin": "26042188AAAAAB9921",
        "form_15cb_cert_date": "2026-06-18",
        "form_15ca_ack_number": "15CA-2026-MUM-892110",
        "form_15ca_filing_date": "2026-06-19",
        "ad_bank_name": "HDFC Bank Ltd",
        "ad_bank_branch": "Fort, Mumbai",
        "remittance_currency": "USD",
        "remittance_fx_rate": 86.5,
    }
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/repatriation",
        json=patch_payload,
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    updated = res.json()
    assert updated["status"] == "ca_certification_pending"
    assert updated["holding_period_months"] >= 36
    assert updated["is_long_term"] is True
    # Capital gain: 60,000,000 - 45,000,000 = 15,000,000
    assert updated["estimated_capital_gain"] == 15000000.0
    # CGT @ 12.5%: 1,875,000
    assert updated["estimated_cgt_amount"] == 1875000.0
    assert updated["form_15cb_udin"] == "26042188AAAAAB9921"
    assert updated["form_15ca_ack_number"] == "15CA-2026-MUM-892110"
    assert updated["remittance_amount_fc"] > 0

    # 4. Standalone CGT Calculation Endpoint (LTCG vs STCG)
    # 4a. LTCG (> 24 months)
    calc_res = await async_client.post(
        "/api/v1/deals/rooms/repatriation/calculate-cgt",
        json={
            "acquisition_date": "2022-01-01",
            "sale_date": "2025-06-01",
            "acquisition_cost": 30000000.0,
            "projected_sale_price": 50000000.0,
            "improvement_costs": 2000000.0,
            "transfer_expenses": 500000.0,
            "currency": "INR",
        },
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert calc_res.status_code == 200, calc_res.text
    calc_data = calc_res.json()
    assert calc_data["is_long_term"] is True
    assert calc_data["applicable_tax_rate_pct"] == 12.5
    # Net sale: 49,500,000. Total cost: 32,000,000. Gain: 17,500,000.
    assert calc_data["estimated_capital_gain"] == 17500000.0
    assert calc_data["estimated_cgt_amount"] == 2187500.0
    assert calc_data["section_195_tds_pct"] == 20.0
    assert calc_data["fema_repatriation_eligible"] is True

    # 4b. STCG (<= 24 months)
    calc_res_stcg = await async_client.post(
        "/api/v1/deals/rooms/repatriation/calculate-cgt",
        json={
            "acquisition_date": "2025-01-01",
            "sale_date": "2025-10-01",
            "acquisition_cost": 30000000.0,
            "projected_sale_price": 35000000.0,
            "currency": "INR",
        },
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert calc_res_stcg.status_code == 200, calc_res_stcg.text
    stcg_data = calc_res_stcg.json()
    assert stcg_data["is_long_term"] is False
    assert stcg_data["applicable_tax_rate_pct"] == 30.0
    assert stcg_data["estimated_capital_gain"] == 5000000.0
    assert stcg_data["estimated_cgt_amount"] == 1500000.0
    assert stcg_data["section_195_tds_pct"] == 30.0
