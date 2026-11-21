"""Tests for Slice S43: Remote Special PoA & Embassy Attestation Tracker.

Verifies consular jurisdiction rules, deed scaffolding with mandatory negative covenants,
5-stage milestone tracking, and Section 18 adjudication rules.
"""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_get_jurisdiction_rules_success(async_client: AsyncClient, seed_test_users: dict):
    headers = {"Authorization": f"Bearer {seed_test_users['owner']['token']}"}
    response = await async_client.get("/api/v1/attestation/rules/AE", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["country_code"] == "AE"
    assert "IVS Global" in data["apostille_or_embassy"] or "CGI Dubai" in data["apostille_or_embassy"]
    assert "Section 18" in data["adjudication_rule"]

    response_gb = await async_client.get("/api/v1/attestation/rules/GB", headers=headers)
    assert response_gb.status_code == 200
    data_gb = response_gb.json()
    assert data_gb["hague_apostille_eligible"] is True
    assert "FCDO" in data_gb["apostille_or_embassy"]


@pytest.mark.asyncio
async def test_get_jurisdiction_rules_not_found(async_client: AsyncClient, seed_test_users: dict):
    headers = {"Authorization": f"Bearer {seed_test_users['owner']['token']}"}
    response = await async_client.get("/api/v1/attestation/rules/XX", headers=headers)
    assert response.status_code == 404
    assert "No verified consular rules" in response.json()["detail"]


@pytest.mark.asyncio
async def test_generate_poa_draft_with_negative_covenants(async_client: AsyncClient, seed_test_users: dict):
    headers = {"Authorization": f"Bearer {seed_test_users['owner']['token']}"}
    payload = {
        "grantor": {
            "full_name": "Arjun Singhal",
            "passport_or_id_number": "Z8941209",
            "nationality": "Indian",
            "residence_address": "Flat 1402, Marina Gate 1, Dubai Marina",
            "email": "arjun@example.com",
            "phone_masked": "+971-50-***-4821",
        },
        "attorney": {
            "full_name": "Deepak Singhal",
            "passport_or_id_number": "Aadhaar ending 8192",
            "nationality": "Indian",
            "residence_address": "B-402, Silver Arch Apartments, Andheri West, Mumbai",
            "email": "deepak@example.com",
            "phone_masked": "+91-9820-***-112",
        },
        "property_title": "Oberoi Sky City 3BHK",
        "property_city": "Mumbai",
        "property_country": "IN",
        "property_legal_description": "Flat No. 1204, 12th Floor, Wing C, CTS No. 419, Borivali East",
        "overseas_jurisdiction": "AE",
        "overseas_city": "Dubai",
        "target_registry_office": "Sub-Registrar Borivali 2, Mumbai",
        "powers_granted": ["EXECUTE_SALE_AGREEMENT", "SUBMIT_REGISTRATION", "OBTAIN_POSSESSION"],
    }

    response = await async_client.post("/api/v1/attestation/poa-draft", json=payload, headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "POA-S43-" in data["draft_id"]
    assert "SPECIAL POWER OF ATTORNEY FOR ACQUISITION" in data["deed_text"]
    assert "Arjun Singhal" in data["deed_text"]
    assert "Deepak Singhal" in data["deed_text"]
    assert "MANDATORY RESTRICTIVE COVENANTS" in data["deed_text"]
    assert len(data["negative_covenants"]) >= 4
    assert any("Cannot sell, mortgage" in c for c in data["negative_covenants"])
    assert len(data["statutory_compliance_checklist"]) >= 4


@pytest.mark.asyncio
async def test_list_and_create_workflows(async_client: AsyncClient, seed_test_users: dict):
    headers = {"Authorization": f"Bearer {seed_test_users['owner']['token']}"}
    list_res = await async_client.get("/api/v1/attestation/workflows", headers=headers)
    assert list_res.status_code == 200
    workflows = list_res.json()
    assert len(workflows) >= 2

    # Create new workflow
    create_payload = {
        "property_title": "Prestige Kingfisher Towers Penthouse",
        "property_city": "Bengaluru",
        "property_country": "IN",
        "grantor_name": "Rohan Deshmukh (NRI - London)",
        "grantor_country": "GB",
        "attorney_name": "Suresh Deshmukh",
        "target_registry_office": "Sub-Registrar Shivajinagar, Bengaluru",
    }
    create_res = await async_client.post("/api/v1/attestation/workflows", json=create_payload, headers=headers)
    assert create_res.status_code == 201
    created_wf = create_res.json()
    assert created_wf["property_title"] == "Prestige Kingfisher Towers Penthouse"
    assert created_wf["grantor_country"] == "GB"
    assert len(created_wf["milestones"]) == 5
    assert created_wf["milestones"][0]["stage"] == "drafting"
    assert created_wf["milestones"][0]["status"] == "verified"


@pytest.mark.asyncio
async def test_update_workflow_milestone(async_client: AsyncClient, seed_test_users: dict):
    headers = {"Authorization": f"Bearer {seed_test_users['owner']['token']}"}
    # Fetch existing
    list_res = await async_client.get("/api/v1/attestation/workflows", headers=headers)
    wf_id = list_res.json()[0]["id"]

    patch_payload = {
        "stage": "notarization",
        "status": "verified",
        "reference_number": "DXB-NOTARY-2026-8819",
        "notes": "Notarized before Dubai Courts Notary Public at Al Barsha Branch",
    }
    patch_res = await async_client.patch(
        f"/api/v1/attestation/workflows/{wf_id}/milestones",
        json=patch_payload,
        headers=headers,
    )
    assert patch_res.status_code == 200
    updated_wf = patch_res.json()
    notary_milestone = next(m for m in updated_wf["milestones"] if m["stage"] == "notarization")
    assert notary_milestone["status"] == "verified"
    assert notary_milestone["reference_number"] == "DXB-NOTARY-2026-8819"
    # Stage should advance to consulate_attestation
    assert updated_wf["current_stage"] == "consulate_attestation"
