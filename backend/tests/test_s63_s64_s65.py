"""Test Suite for Slice S63 (Property Insurance Desk), Slice S64 (Golden Visa Qualification), and Slice S65 (HOA Maintenance Auto-Pay Desk)."""
import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_s63_s64_s65_complete_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-s63",
            email="buyer-s63@example.com",
            name="Buyer InsuranceVisaHOA",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-s63",
            email="seller-s63@example.com",
            name="Seller InsuranceVisaHOA",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-s63",
            email="stranger-s63@example.com",
            name="Stranger S63",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-s63-1", name="Global Asset Desk WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-s63-1",
            owner_id=seller.id,
            title="Dubai Marina Horizon Tower",
            property_type=PropertyType.APARTMENT,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-s63-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=2500000,
            currency="AED",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-s63-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            current_stage=DealStage.REGISTRATION,
            agreed_price=680000.0,
            currency="USD",
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    stranger_token = create_access_token(stranger.id)
    headers_buyer = {"Authorization": f"Bearer {buyer_token}"}
    headers_stranger = {"Authorization": f"Bearer {stranger_token}"}

    # ==========================================
    # 1. Authorization checks (Stranger 403)
    # ==========================================
    r = await async_client.get("/api/v1/deals/rooms/room-s63-1/property-insurance", headers=headers_stranger)
    assert r.status_code == 403

    r = await async_client.get("/api/v1/deals/rooms/room-s63-1/golden-visa", headers=headers_stranger)
    assert r.status_code == 403

    r = await async_client.get("/api/v1/deals/rooms/room-s63-1/hoa-maintenance", headers=headers_stranger)
    assert r.status_code == 403

    # ==========================================
    # 2. Slice S63: Property Insurance Protection Desk
    # ==========================================
    r = await async_client.get("/api/v1/deals/rooms/room-s63-1/property-insurance", headers=headers_buyer)
    assert r.status_code == 200
    ins_data = r.json()
    assert ins_data["deal_room_id"] == "room-s63-1"
    assert ins_data["status"] == "quote_requested"
    assert ins_data["coverage_amount_usd"] == 500000.0
    assert "NOT an insurance underwriter" in ins_data["disclaimer"]

    # Calculate custom insurance premium
    calc_ins_payload = {
        "policy_type": "comprehensive_package",
        "coverage_amount_usd": 750000.0,
        "deductible_amount_usd": 2500.0,
        "title_defect_indemnity_active": True,
        "natural_hazard_coverage": True,
        "landlord_liability_active": True,
    }
    r = await async_client.post(
        "/api/v1/deals/rooms/room-s63-1/property-insurance/calculate",
        headers=headers_buyer,
        json=calc_ins_payload,
    )
    assert r.status_code == 200
    updated_ins = r.json()
    assert updated_ins["coverage_amount_usd"] == 750000.0
    assert updated_ins["deductible_amount_usd"] == 2500.0
    assert updated_ins["annual_premium_usd"] > 0

    # Update insurance policy status
    patch_ins_payload = {
        "status": "binder_issued",
        "policy_number": "POL-UAE-2026-DXB-901",
        "effective_date": "2026-12-01",
        "notes": "Underwriter binder issued upon title defect clearance.",
    }
    r = await async_client.patch(
        "/api/v1/deals/rooms/room-s63-1/property-insurance/status",
        headers=headers_buyer,
        json=patch_ins_payload,
    )
    assert r.status_code == 200
    patched_ins = r.json()
    assert patched_ins["status"] == "binder_issued"
    assert patched_ins["policy_number"] == "POL-UAE-2026-DXB-901"
    assert patched_ins["effective_date"] == "2026-12-01"

    # ==========================================
    # 3. Slice S64: Golden Visa Qualification Desk
    # ==========================================
    r = await async_client.get("/api/v1/deals/rooms/room-s63-1/golden-visa", headers=headers_buyer)
    assert r.status_code == 200
    gv_data = r.json()
    assert gv_data["deal_room_id"] == "room-s63-1"
    assert gv_data["jurisdiction"] == "uae_golden_visa"
    assert gv_data["qualification_status"] == "eligible"
    assert "NOT an immigration consultancy" in gv_data["disclaimer"]

    # Calculate eligibility with high mortgage encumbrance (causing ineligibility)
    calc_gv_payload = {
        "jurisdiction": "uae_golden_visa",
        "property_equity_value_usd": 600000.0,
        "mortgage_encumbrance_usd": 400000.0,
        "family_dependents_included": 3,
        "fema_compliance_status": "compliant",
    }
    r = await async_client.post(
        "/api/v1/deals/rooms/room-s63-1/golden-visa/calculate",
        headers=headers_buyer,
        json=calc_gv_payload,
    )
    assert r.status_code == 200
    calc_gv = r.json()
    assert calc_gv["unencumbered_equity_ratio"] < 50.0
    assert calc_gv["qualification_status"] == "ineligible"  # 200k < 545k threshold

    # Recalculate with sufficient equity
    calc_gv_payload_pass = {
        "jurisdiction": "uae_golden_visa",
        "property_equity_value_usd": 700000.0,
        "mortgage_encumbrance_usd": 100000.0,
        "family_dependents_included": 3,
        "fema_compliance_status": "compliant",
    }
    r = await async_client.post(
        "/api/v1/deals/rooms/room-s63-1/golden-visa/calculate",
        headers=headers_buyer,
        json=calc_gv_payload_pass,
    )
    assert r.status_code == 200
    assert r.json()["qualification_status"] == "eligible"

    # Update Golden Visa status
    patch_gv_payload = {
        "qualification_status": "submitted_to_authority",
        "authority_reference_number": "GDRFA-GV-2026-DXB-7718",
        "notes": "Dossier uploaded to GDRFA Dubai Land Department portal.",
    }
    r = await async_client.patch(
        "/api/v1/deals/rooms/room-s63-1/golden-visa/status",
        headers=headers_buyer,
        json=patch_gv_payload,
    )
    assert r.status_code == 200
    patched_gv = r.json()
    assert patched_gv["qualification_status"] == "submitted_to_authority"
    assert patched_gv["authority_reference_number"] == "GDRFA-GV-2026-DXB-7718"

    # ==========================================
    # 4. Slice S65: Multi-Currency HOA Maintenance Desk
    # ==========================================
    r = await async_client.get("/api/v1/deals/rooms/room-s63-1/hoa-maintenance", headers=headers_buyer)
    assert r.status_code == 200
    hoa_data = r.json()
    assert hoa_data["deal_room_id"] == "room-s63-1"
    assert hoa_data["regulatory_authority"] == "mollak_rera"
    assert hoa_data["clearance_status"] == "no_dues_cleared"
    assert "NEVER holds customer funds" in hoa_data["disclaimer"]

    # Recalculate HOA service charges & sinking reserve
    recalc_hoa_payload = {
        "community_name": "Dubai Marina Horizon Community",
        "management_company": "Emaar / Kingfield Owners Association Management",
        "regulatory_authority": "mollak_rera",
        "annual_service_charge_sqft": 22.0,
        "total_area_sqft": 1500.0,
        "currency": "AED",
        "payment_frequency": "quarterly",
        "escrow_autopay_authorized": True,
    }
    r = await async_client.post(
        "/api/v1/deals/rooms/room-s63-1/hoa-maintenance/recalculate",
        headers=headers_buyer,
        json=recalc_hoa_payload,
    )
    assert r.status_code == 200
    recalc_hoa = r.json()
    assert recalc_hoa["total_annual_charge"] == 33000.0  # 22 * 1500
    assert recalc_hoa["sinking_reserve_fund_amount"] == 6600.0  # 20%
    assert recalc_hoa["general_fund_amount"] == 26400.0  # 80%

    # Update HOA status
    patch_hoa_payload = {
        "clearance_status": "payment_pending",
        "next_due_date": "2027-01-15",
        "notes": "Q1 2027 Mollak invoice generated and queued for escrow disbursal.",
    }
    r = await async_client.patch(
        "/api/v1/deals/rooms/room-s63-1/hoa-maintenance/status",
        headers=headers_buyer,
        json=patch_hoa_payload,
    )
    assert r.status_code == 200
    patched_hoa = r.json()
    assert patched_hoa["clearance_status"] == "payment_pending"
    assert patched_hoa["next_due_date"] == "2027-01-15"
