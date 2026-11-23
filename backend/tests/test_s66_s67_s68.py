import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_s66_s67_s68_complete_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-s66",
            email="buyer-s66@example.com",
            name="Buyer PoAOffplanGains",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-s66",
            email="seller-s66@example.com",
            name="Seller PoAOffplanGains",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-s66",
            email="stranger-s66@example.com",
            name="Stranger S66",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-s66-1", name="Global Desk WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-s66-1",
            owner_id=seller.id,
            title="Dubai Creek Harbour Off-Plan",
            property_type=PropertyType.APARTMENT,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-s66-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=850000.0,
            currency="USD",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-s66-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            agreed_price=850000.0,
            currency="USD",
            current_stage=DealStage.REGISTRATION,
            is_active=True,
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    seller_token = create_access_token(seller.id)
    stranger_token = create_access_token(stranger.id)

    buyer_headers = {"Authorization": f"Bearer {buyer_token}"}
    seller_headers = {"Authorization": f"Bearer {seller_token}"}
    stranger_headers = {"Authorization": f"Bearer {stranger_token}"}
    room_id = room.id

    # =========================================================================
    # SLICE S66: Cross-Border PoA & Embassy Attestation Desk
    # =========================================================================
    # 1. Stranger 403
    res = await async_client.get(f"/api/v1/deals/rooms/{room_id}/cross-border-poa", headers=stranger_headers)
    assert res.status_code == 403

    # 2. Buyer get default PoA record
    res = await async_client.get(f"/api/v1/deals/rooms/{room_id}/cross-border-poa", headers=buyer_headers)
    assert res.status_code == 200
    poa_data = res.json()
    assert poa_data["deal_room_id"] == room_id
    assert poa_data["status"] == "drafting"
    assert poa_data["poa_scope"] == "property_purchase"
    assert "NOT a legal notary" in poa_data["statutory_disclaimer"]

    # 3. Update PoA with Notarization and MOFA Attestation
    poa_update = {
        "attorney_name": "Al Tamimi & Company Advocates",
        "notary_status": "notarized",
        "apostille_ref": "APOST-DELHI-2026-99120",
        "mofa_attestation_status": "attested",
        "mofa_attestation_number": "MOFA-DXB-2026-5541",
        "consular_stamp_verified": True,
        "notes": "Original consular stamp inspected and registered with DLD legal department.",
    }
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room_id}/cross-border-poa/status",
        json=poa_update,
        headers=buyer_headers,
    )
    assert res.status_code == 200
    updated_poa = res.json()
    assert updated_poa["attorney_name"] == "Al Tamimi & Company Advocates"
    assert updated_poa["notary_status"] == "notarized"
    assert updated_poa["mofa_attestation_status"] == "attested"
    assert updated_poa["consular_stamp_verified"] is True
    assert updated_poa["status"] == "fully_attested"

    # =========================================================================
    # SLICE S67: Expat Off-Plan Milestone Construction Tracker & Oqood Desk
    # =========================================================================
    # 1. Stranger 403
    res = await async_client.get(f"/api/v1/deals/rooms/{room_id}/offplan-construction", headers=stranger_headers)
    assert res.status_code == 403

    # 2. Buyer gets default off-plan record
    res = await async_client.get(f"/api/v1/deals/rooms/{room_id}/offplan-construction", headers=buyer_headers)
    assert res.status_code == 200
    offplan_data = res.json()
    assert offplan_data["deal_room_id"] == room_id
    assert offplan_data["project_name"] == "Burj Crown Residences"
    assert offplan_data["completion_percentage"] == 45.0
    assert offplan_data["developer_disbursement_authorized"] is False
    assert "licensed project escrow accounts" in offplan_data["statutory_disclaimer"]

    # 3. Update construction inspection audit & authorize developer disbursement
    offplan_update = {
        "construction_stage": "mep_facade",
        "completion_percentage": 65.0,
        "inspection_authority": "rera_dld_audit",
        "last_inspection_date": "2026-11-22",
        "developer_disbursement_authorized": True,
        "disbursement_amount_usd": 120000.0,
        "liquidated_damages_risk_flag": False,
        "notes": "RERA site engineer approved 65% completion milestone.",
    }
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room_id}/offplan-construction/status",
        json=offplan_update,
        headers=buyer_headers,
    )
    assert res.status_code == 200
    updated_offplan = res.json()
    assert updated_offplan["construction_stage"] == "mep_facade"
    assert updated_offplan["completion_percentage"] == 65.0
    assert updated_offplan["developer_disbursement_authorized"] is True
    assert updated_offplan["disbursement_amount_usd"] == 120000.0
    assert updated_offplan["status"] == "disbursement_approved"

    # =========================================================================
    # SLICE S68: Cross-Border Seller Capital Gains & Repatriation Clearance Desk
    # =========================================================================
    # 1. Stranger 403
    res = await async_client.get(f"/api/v1/deals/rooms/{room_id}/seller-repatriation", headers=stranger_headers)
    assert res.status_code == 403

    # 2. Seller gets default capital gains calculation
    res = await async_client.get(f"/api/v1/deals/rooms/{room_id}/seller-repatriation", headers=seller_headers)
    assert res.status_code == 200
    gains_data = res.json()
    assert gains_data["deal_room_id"] == room_id
    assert gains_data["clearance_status"] == "assessment_pending"
    assert "NOT a chartered accountancy firm" in gains_data["statutory_disclaimer"]

    # 3. Recalculate capital gains with DTAA treaty relief
    calc_payload = {
        "gross_sale_proceeds_usd": 1000000.0,
        "original_purchase_cost_usd": 600000.0,
        "holding_period_months": 36,
        "cost_inflation_index_ratio": 1.15,
        "dtaa_treaty_applicable": True,
    }
    res = await async_client.post(
        f"/api/v1/deals/rooms/{room_id}/seller-repatriation/calculate",
        json=calc_payload,
        headers=seller_headers,
    )
    assert res.status_code == 200
    calc_res = res.json()
    # indexed_cost = 600,000 * 1.15 = 690,000
    # capital_gains = 1,000,000 - 690,000 = 310,000
    # withholding_tax = 310,000 * 20% = 62,000
    # net_repatriable = 1,000,000 - 62,000 = 938,000
    assert calc_res["indexed_cost_of_acquisition_usd"] == 690000.0
    assert calc_res["capital_gains_usd"] == 310000.0
    assert calc_res["withholding_tax_tds_usd"] == 62000.0
    assert calc_res["dtaa_tax_rate_percent"] == 20.0
    assert calc_res["net_repatriable_amount_usd"] == 938000.0

    # 4. Update Chartered Accountant Form 15CA/CB UDIN verification
    clearance_payload = {
        "form_15ca_acknowledgment_number": "15CA-2026-MUM-881290",
        "form_15cb_udin_number": "26099120AAAA11928",
        "chartered_accountant_name": "PwC Global Expat Tax Services",
        "destination_bank_country": "AE",
        "clearance_status": "udin_verified",
        "notes": "15CB certificate certified by partner chartered accountant and uploaded to RBI portal.",
    }
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room_id}/seller-repatriation/clearance",
        json=clearance_payload,
        headers=seller_headers,
    )
    assert res.status_code == 200
    cleared = res.json()
    assert cleared["form_15cb_udin_number"] == "26099120AAAA11928"
    assert cleared["clearance_status"] == "udin_verified"
