"""Test Suite for Slice S60 (Mortgage Pre-Approval), Slice S61 (Handover Snagging), and Slice S62 (Municipal Property Tax & Form 15CA/CB)."""
import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_s60_s61_s62_complete_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-s60",
            email="buyer-s60@example.com",
            name="Buyer MortgageSnagTax",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-s60",
            email="seller-s60@example.com",
            name="Seller MortgageSnagTax",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-s60",
            email="stranger-s60@example.com",
            name="Stranger S60",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-s60-1", name="CrossBorder Asset WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-s60-1",
            owner_id=seller.id,
            title="Bengaluru Tech Park Penthouse",
            property_type=PropertyType.APARTMENT,
            city="Bangalore",
            country_code="IN",
        )
        session.add(prop)

        listing = Listing(
            id="list-s60-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=35000000,
            currency="INR",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-s60-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            current_stage=DealStage.REGISTRATION,
            agreed_price=450000.0,
            currency="USD",
        )
        session.add(room)
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    stranger_token = create_access_token(stranger.id)
    headers_buyer = {"Authorization": f"Bearer {buyer_token}"}
    headers_stranger = {"Authorization": f"Bearer {stranger_token}"}

    # ==========================================
    # S60: Mortgage Pre-Approval Desk
    # ==========================================
    # 1. Stranger blocked with 403
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/mortgage-preapproval",
        headers=headers_stranger,
    )
    assert res.status_code == 403

    # 2. Buyer retrieves default mortgage pre-approval
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/mortgage-preapproval",
        headers=headers_buyer,
    )
    assert res.status_code == 200
    m_data = res.json()
    assert m_data["deal_room_id"] == room.id
    assert m_data["pre_approval_status"] == "indicative_eligible"
    assert "NOT a mortgage lender" in m_data["disclaimer"]

    # 3. Buyer recalculates eligibility with higher income & custom loan request
    res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/mortgage-preapproval/calculate",
        headers=headers_buyer,
        json={
            "jurisdiction": "in",
            "employment_type": "expat_nri",
            "annual_income_usd": 150000.0,
            "existing_emi_usd": 1200.0,
            "property_value_usd": 500000.0,
            "requested_loan_amount_usd": 320000.0,
            "eligible_tenor_months": 240,
        },
    )
    assert res.status_code == 200
    calc_data = res.json()
    assert calc_data["annual_income_usd"] == 150000.0
    assert calc_data["max_eligible_loan_amount_usd"] > 0
    assert calc_data["indicative_ltv_pct"] == 64.0
    assert calc_data["pre_approval_status"] == "indicative_eligible"

    # 4. Buyer updates status to submitted_to_bank
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/mortgage-preapproval/status",
        headers=headers_buyer,
        json={
            "pre_approval_status": "submitted_to_bank",
            "partner_bank_name": "ICICI NRI Home Loans Singapore Branch",
            "notes": "Dossier uploaded with NRE bank statements and salary slips.",
        },
    )
    assert res.status_code == 200
    assert res.json()["pre_approval_status"] == "submitted_to_bank"
    assert res.json()["partner_bank_name"] == "ICICI NRI Home Loans Singapore Branch"

    # ==========================================
    # S61: Handover Snagging Desk
    # ==========================================
    # 1. Stranger blocked with 403
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/handover-snagging",
        headers=headers_stranger,
    )
    assert res.status_code == 403

    # 2. Buyer retrieves default snagging report
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/handover-snagging",
        headers=headers_buyer,
    )
    assert res.status_code == 200
    snag_data = res.json()
    assert snag_data["deal_room_id"] == room.id
    assert snag_data["snags_total_count"] == 3
    assert snag_data["critical_snags_count"] == 1
    assert "Teyrano does not inspect buildings directly" in snag_data["disclaimer"]

    # 3. Buyer logs custom snag items
    new_snags = [
        {
            "id": "snag-001",
            "category": "electrical",
            "title": "Loose earthing connection in kitchen island power point",
            "location": "Modular Kitchen",
            "severity": "critical",
            "status": "open",
            "photo_evidence_url": "https://vault.teyrano.internal/evidence/kitchen-earthing.jpg",
            "contractor_response": "Electrician deployed for rewiring.",
        },
        {
            "id": "snag-002",
            "category": "finishing",
            "title": "Paint discoloration on foyer ceiling panel",
            "location": "Entrance Foyer",
            "severity": "minor",
            "status": "verified_resolved",
            "photo_evidence_url": "https://vault.teyrano.internal/evidence/foyer-paint.jpg",
            "contractor_response": "Ceiling touched up with primer and top coat.",
        },
    ]
    res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/handover-snagging/log-snags",
        headers=headers_buyer,
        json={
            "inspector_role": "rics_certified_partner",
            "inspection_date": "2026-11-22",
            "rectification_deadline": "2026-12-01",
            "snags": new_snags,
        },
    )
    assert res.status_code == 200
    logged_snag_data = res.json()
    assert logged_snag_data["snags_total_count"] == 2
    assert logged_snag_data["snags_resolved_count"] == 1
    assert logged_snag_data["critical_snags_count"] == 1
    assert logged_snag_data["status"] == "snags_logged"

    # 4. Update status and signoff
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/handover-snagging/status",
        headers=headers_buyer,
        json={
            "status": "signoff_completed",
            "contractor_signoff": True,
            "buyer_signoff": True,
        },
    )
    assert res.status_code == 200
    assert res.json()["status"] == "signoff_completed"
    assert res.json()["contractor_signoff"] is True
    assert res.json()["buyer_signoff"] is True

    # ==========================================
    # S62: Municipal Property Tax & Form 15CA/CB Desk
    # ==========================================
    # 1. Stranger blocked with 403
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/municipal-tax",
        headers=headers_stranger,
    )
    assert res.status_code == 403

    # 2. Buyer retrieves municipal tax record
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/municipal-tax",
        headers=headers_buyer,
    )
    assert res.status_code == 200
    tax_data = res.json()
    assert tax_data["deal_room_id"] == room.id
    assert tax_data["tax_authority"] == "bbmp_property_tax"
    assert "Teyrano is not a tax authority" in tax_data["disclaimer"]

    # 3. Buyer updates tax assessment parameters
    res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/municipal-tax",
        headers=headers_buyer,
        json={
            "tax_authority": "bmc_property_tax",
            "assessment_year": "2026-2027",
            "annual_tax_due": 620.0,
            "currency": "USD",
            "challan_reference_no": "BMC-SAS-991823",
            "ca_form_15cb_required": True,
        },
    )
    assert res.status_code == 200
    updated_tax = res.json()
    assert updated_tax["tax_authority"] == "bmc_property_tax"
    assert updated_tax["annual_tax_due"] == 620.0
    assert updated_tax["challan_reference_no"] == "BMC-SAS-991823"

    # 4. Buyer updates status to paid_verified and ca_certified
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/municipal-tax/status",
        headers=headers_buyer,
        json={
            "payment_status": "paid_verified",
            "ca_form_15cb_status": "ca_certified",
            "ca_membership_no": "ICAI-981240",
            "dossier_url": "https://vault.teyrano.internal/dossiers/bmc-tax-paid-2026.pdf",
        },
    )
    assert res.status_code == 200
    final_tax = res.json()
    assert final_tax["payment_status"] == "paid_verified"
    assert final_tax["ca_form_15cb_status"] == "ca_certified"
    assert final_tax["ca_membership_no"] == "ICAI-981240"
