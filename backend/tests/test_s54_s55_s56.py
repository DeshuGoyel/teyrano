"""Test Suite for S54 (Escrow Split), S55 (PoA Video KYC), and S56 (Utility Desk)."""
import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace
from app.models.deal import DealRoom, DealStage
from app.models.property import Property, Listing, PropertyType, ListingType, ListingStatus
from app.schemas.poa_attestation import PoAWorkflowCreate
from app.services.poa_attestation import create_workflow
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_s54_s55_s56_complete_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        buyer = User(
            id="user-buyer-s54",
            email="buyer-s54@example.com",
            name="Buyer CrossBorder",
            password_hash=get_password_hash("Password123!"),
        )
        seller = User(
            id="user-seller-s54",
            email="seller-s54@example.com",
            name="Seller CrossBorder",
            password_hash=get_password_hash("Password123!"),
        )
        stranger = User(
            id="user-stranger-s54",
            email="stranger-s54@example.com",
            name="Stranger S54",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([buyer, seller, stranger])

        ws = Workspace(id="ws-s54-1", name="CrossBorder WS", owner_id=buyer.id)
        session.add(ws)

        prop = Property(
            id="prop-s54-1",
            owner_id=seller.id,
            title="Palm Jumeirah Signature Villa",
            property_type=PropertyType.VILLA,
            city="Dubai",
            country_code="AE",
        )
        session.add(prop)

        listing = Listing(
            id="list-s54-1",
            property_id=prop.id,
            seller_id=seller.id,
            asking_price=30000000,
            currency="AED",
            listing_type=ListingType.SALE,
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)

        room = DealRoom(
            id="room-s54-1",
            listing_id=listing.id,
            buyer_id=buyer.id,
            seller_id=seller.id,
            current_stage=DealStage.REGISTRATION,
            agreed_price=28000000,
            currency="AED",
            escrow_partner="First Abu Dhabi Escrow Services",
            escrow_reference="ESC-FAB-2026-9021",
            is_active=True,
        )
        session.add(room)

        # Special PoA workflow for S55
        workflow = create_workflow(
            PoAWorkflowCreate(
                property_title=prop.title,
                property_city=prop.city,
                property_country=prop.country_code,
                grantor_name=buyer.name,
                grantor_country="AE",
                attorney_name=seller.name,
                target_registry_office="Sub-Registrar Worli, Mumbai",
            )
        )
        await session.commit()

    buyer_token = create_access_token(buyer.id)
    stranger_token = create_access_token(stranger.id)

    # =========================================================================
    # S54: Multi-Currency Escrow Milestone Split
    # =========================================================================
    # 1. Stranger access denied (403)
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/escrow-split",
        headers={"Authorization": f"Bearer {stranger_token}"},
    )
    assert res.status_code == 403, res.text

    # 2. Buyer retrieves / initializes milestone split
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/escrow-split",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    split = res.json()
    assert split["deal_room_id"] == room.id
    assert split["status"] == "active"
    assert len(split["disbursal_items"]) == 4
    assert split["licensed_escrow_partner"] == "First Abu Dhabi Escrow Services"
    assert "statutory_disclaimer" in split

    deposit_milestone = split["disbursal_items"][0]
    assert deposit_milestone["milestone_code"] == "DEPOSIT_10"
    assert deposit_milestone["status"] == "released"

    title_milestone = split["disbursal_items"][1]
    assert title_milestone["milestone_code"] == "TITLE_CLEARANCE_40"
    assert title_milestone["status"] == "pending"

    # 3. Release Title Clearance milestone
    res = await async_client.patch(
        f"/api/v1/deals/rooms/{room.id}/escrow-split/milestones/{title_milestone['id']}",
        json={"status": "released", "partner_transaction_ref": "FAB-SWIFT-CLEAR-99120"},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    updated_split = res.json()
    updated_title = [m for m in updated_split["disbursal_items"] if m["id"] == title_milestone["id"]][0]
    assert updated_title["status"] == "released"
    assert updated_title["partner_transaction_ref"] == "FAB-SWIFT-CLEAR-99120"
    assert updated_title["released_at"] is not None

    # =========================================================================
    # S55: Automated Digital PoA Video KYC & Notary Timestamping
    # =========================================================================
    # 1. Stranger access denied (403)
    res = await async_client.get(
        f"/api/v1/attestations/workflows/{workflow.id}/video-kyc",
        headers={"Authorization": f"Bearer {stranger_token}"},
    )
    assert res.status_code == 403, res.text

    # 2. Buyer gets or creates Video KYC session
    res = await async_client.get(
        f"/api/v1/attestations/workflows/{workflow.id}/video-kyc",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    vkyc = res.json()
    assert vkyc["attestation_workflow_id"] == workflow.id
    assert vkyc["status"] == "pending"
    assert "session_reference" in vkyc
    assert "statutory_disclaimer" in vkyc

    # 3. Submit Video KYC liveliness session
    res = await async_client.post(
        f"/api/v1/attestations/workflows/{workflow.id}/video-kyc/submit",
        json={"geo_hash": "25.2048N_55.2708E", "notes": "Liveliness eye-blink and head turn verified."},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    completed_vkyc = res.json()
    assert completed_vkyc["status"] == "session_completed"
    assert completed_vkyc["liveliness_score"] >= 98.0
    assert completed_vkyc["id_face_match_confidence"] >= 99.0

    # 4. Accredited Notary Public records statutory timestamp
    res = await async_client.patch(
        f"/api/v1/attestations/workflows/{workflow.id}/video-kyc/notarize",
        json={
            "notary_accreditation_number": "DIFC-NOTARY-PUB-2026-881",
            "notes": "Identity authenticated via live biometrics session under Hague Apostille convention.",
        },
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    notarized_vkyc = res.json()
    assert notarized_vkyc["status"] == "verified_by_notary"
    assert notarized_vkyc["notary_accreditation_number"] == "DIFC-NOTARY-PUB-2026-881"
    assert notarized_vkyc["notary_timestamp"] is not None

    # =========================================================================
    # S56: Post-Possession NRI Utility & Municipality Tax Auto-Debit Desk
    # =========================================================================
    # 1. Stranger access denied (403)
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/utility-manager",
        headers={"Authorization": f"Bearer {stranger_token}"},
    )
    assert res.status_code == 403, res.text

    # 2. Buyer initializes or retrieves utility desk
    res = await async_client.get(
        f"/api/v1/deals/rooms/{room.id}/utility-manager",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    desk = res.json()
    assert desk["deal_room_id"] == room.id
    assert len(desk["accounts"]) >= 2
    assert desk["total_unpaid_local"] > 0
    assert "statutory_disclaimer" in desk

    # 3. Add new utility account (e.g. broadband)
    res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/utility-manager/accounts",
        json={
            "utility_type": "broadband",
            "provider_name": "Etisalat / Du Fibre",
            "account_consumer_number": "DU-FIBRE-882190",
            "billing_cycle": "monthly",
            "mandate_bank": "Emirates NBD Debit Card",
        },
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    updated_desk = res.json()
    assert len(updated_desk["accounts"]) >= 3
    broadband_acc = [a for a in updated_desk["accounts"] if a["account_consumer_number"] == "DU-FIBRE-882190"][0]
    assert broadband_acc["utility_type"] == "broadband"

    # 4. Record bill payment
    first_bill = updated_desk["accounts"][0]["bills"][0]
    assert first_bill["status"] == "unpaid"
    res = await async_client.post(
        f"/api/v1/deals/rooms/{room.id}/utility-manager/bills/{first_bill['id']}/record-payment",
        json={"payment_clearance_ref": "AUTODEBIT-ENBD-TX-8821094"},
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert res.status_code == 200, res.text
    cleared_desk = res.json()
    cleared_bill = [
        b
        for a in cleared_desk["accounts"]
        for b in a["bills"]
        if b["id"] == first_bill["id"]
    ][0]
    assert cleared_bill["status"] == "paid"
    assert cleared_bill["payment_clearance_ref"] == "AUTODEBIT-ENBD-TX-8821094"
    assert cleared_bill["paid_at"] is not None
