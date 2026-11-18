"""Security boundary for private agent-license review and listing intake.

Agent profiles are self-registered. Their license_verified and verified_at fields
remain server-controlled through an audited platform-admin decision; that decision
does not supply listing consent or publish any listing.
"""

import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.models.agent_profile import AgentProfile
from app.models.listing_import import ListingImport
from app.models.models import AuditLog
from app.models.property import Listing, ListingStatus
from tests.conftest import TestSessionLocal

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PROFILE = "/api/v1/agents/profile"
REVIEW = "/api/v1/agents/admin/profiles/{agent_id}/license-verification"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str) -> dict[str, str]:
    response = await client.post(
        f"{AUTH}/register",
        json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Agent Applicant", "password": PW},
    )
    assert response.status_code == 201, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


async def _register_admin(client: AsyncClient, monkeypatch, email: str) -> dict[str, str]:
    from app.core.config import settings

    monkeypatch.setattr(settings, "BOOTSTRAP_ADMIN_EMAILS", [email])
    return await _register(client, email)


def _review(decision: str, evidence: str, reason: str) -> dict[str, str]:
    return {"decision": decision, "evidence_reference": evidence, "reason": reason}


async def _create_profile(client: AsyncClient, headers: dict[str, str], email: str) -> dict:
    return await client.post(
        PROFILE,
        json={
            "display_name": email,
            "license_number": "CLAIMED-123",
            "license_country": "IN",
        },
        headers=headers,
    )


async def test_agent_cannot_self_assert_license_verification(async_client: AsyncClient):
    headers = await _register(async_client, "agent.self-verify@teyrano.example")
    forged = {
        "display_name": "Applicant Agent",
        "license_number": "CLAIMED-123",
        "license_country": "IN",
        "license_verified": True,
        "verified_at": "2026-11-14T12:00:00Z",
    }

    created = await async_client.post(PROFILE, json=forged, headers=headers)

    assert created.status_code == 201, created.text
    assert created.json()["license_verified"] is False
    assert created.json()["verified_at"] is None
    profile_id = created.json()["id"]

    update = await async_client.put(
        PROFILE,
        json={"license_verified": True, "verified_at": "2026-11-14T12:00:00Z"},
        headers=headers,
    )
    assert update.status_code == 200, update.text
    assert update.json()["license_verified"] is False
    assert update.json()["verified_at"] is None

    async with TestSessionLocal() as session:
        stored = await session.get(AgentProfile, profile_id)
        assert stored is not None
        assert stored.license_verified is False
        assert stored.verified_at is None


async def test_license_review_requires_platform_admin_not_public_or_workspace_roles(
    async_client: AsyncClient, seed_test_users
):
    profile = await _create_profile(
        async_client,
        {"Authorization": f"Bearer {seed_test_users['owner']['token']}"},
        "Owner Agent",
    )
    assert profile.status_code == 201, profile.text
    url = REVIEW.format(agent_id=profile.json()["id"])
    body = _review("approve", "regulator-record-1", "License checked against the regulator")

    anonymous = await async_client.post(url, json=body)
    owner = await async_client.post(
        url, json=body, headers={"Authorization": f"Bearer {seed_test_users['owner']['token']}"}
    )
    editor = await async_client.post(
        url, json=body, headers={"Authorization": f"Bearer {seed_test_users['editor']['token']}"}
    )

    assert anonymous.status_code == 401
    assert owner.status_code == 403
    assert editor.status_code == 403
    async with TestSessionLocal() as session:
        stored = await session.get(AgentProfile, profile.json()["id"])
        assert stored is not None
        assert stored.license_verified is False and stored.verified_at is None


async def test_platform_admin_cannot_review_their_own_agent_profile(
    async_client: AsyncClient, monkeypatch
):
    admin = await _register_admin(async_client, monkeypatch, "agent.admin.self@teyrano.example")
    profile = await _create_profile(async_client, admin, "Admin Agent")
    assert profile.status_code == 201, profile.text

    response = await async_client.post(
        REVIEW.format(agent_id=profile.json()["id"]),
        json=_review("approve", "regulator-record-self", "Manual check"),
        headers=admin,
    )

    assert response.status_code == 403, response.text
    async with TestSessionLocal() as session:
        stored = await session.get(AgentProfile, profile.json()["id"])
        assert stored is not None
        assert stored.license_verified is False and stored.verified_at is None


async def test_platform_admin_approval_and_revocation_are_audited_and_license_locked(
    async_client: AsyncClient, monkeypatch
):
    admin = await _register_admin(async_client, monkeypatch, "agent.review.admin@teyrano.example")
    agent = await _register(async_client, "agent.review.target@teyrano.example")
    profile = await _create_profile(async_client, agent, "Target Agent")
    assert profile.status_code == 201, profile.text
    profile_id = profile.json()["id"]
    url = REVIEW.format(agent_id=profile_id)

    missing_evidence = await async_client.post(
        url,
        json={"decision": "approve", "reason": "Checked the official license"},
        headers=admin,
    )
    assert missing_evidence.status_code == 422

    approved = await async_client.post(
        url,
        json=_review("approve", "regulator-record-2026-42", "Matched the number and agent name to the official registry"),
        headers=admin,
    )
    assert approved.status_code == 200, approved.text
    approval_body = approved.json()
    assert approval_body["license_verified"] is True
    assert approval_body["verified_at"] is not None
    assert approval_body["actor_user_id"]
    assert approval_body["recorded_at"] is not None
    assert "not independently validated" in approval_body["evidence_note"]

    changed_license = await async_client.put(
        PROFILE, json={"license_number": "CHANGED-999"}, headers=agent
    )
    assert changed_license.status_code == 409, changed_license.text

    revoked = await async_client.post(
        url,
        json=_review("revoke", "regulator-alert-2026-43", "The regulator reported that the license is no longer active"),
        headers=admin,
    )
    assert revoked.status_code == 200, revoked.text
    revocation_body = revoked.json()
    assert revocation_body["license_verified"] is False
    assert revocation_body["verified_at"] is None

    async with TestSessionLocal() as session:
        stored = await session.get(AgentProfile, profile_id)
        assert stored is not None
        assert stored.license_verified is False and stored.verified_at is None
        approval = await session.get(AuditLog, approval_body["audit_event_id"])
        revocation = await session.get(AuditLog, revocation_body["audit_event_id"])
        assert approval is not None and approval.hash
        assert approval.user_id == approval_body["actor_user_id"]
        assert approval.created_at is not None
        assert approval.action == "agent.license_verification.approved"
        assert approval.metadata_info["decision"] == "approve"
        assert approval.metadata_info["evidence_reference"] == "regulator-record-2026-42"
        assert "official registry" in approval.metadata_info["reason"]
        assert revocation is not None and revocation.hash
        assert revocation.user_id == approval.user_id
        assert revocation.created_at is not None
        assert revocation.action == "agent.license_verification.revoked"
        assert revocation.metadata_info["decision"] == "revoke"
        assert revocation.metadata_info["evidence_reference"] == "regulator-alert-2026-43"
        assert "no longer active" in revocation.metadata_info["reason"]


async def test_license_approval_is_not_consent_and_never_auto_publishes(
    async_client: AsyncClient, monkeypatch
):
    admin = await _register_admin(async_client, monkeypatch, "agent.intake.admin@teyrano.example")
    agent = await _register(async_client, "agent.intake.target@teyrano.example")
    profile = await _create_profile(async_client, agent, "Intake Agent")
    assert profile.status_code == 201, profile.text
    agent_id = profile.json()["id"]

    approval = await async_client.post(
        REVIEW.format(agent_id=agent_id),
        json=_review("approve", "registry-record-intake", "License confirmed through the regulator"),
        headers=admin,
    )
    assert approval.status_code == 200, approval.text

    batch = {
        "site": "https://www.harbourrealty.ae",
        "listings": [{
            "source": {
                "type": "agent_website",
                "url": "https://www.harbourrealty.ae/listings/verified-agent-home",
                "tool": "manual-test",
            },
            "agent_id": agent_id,
            "purpose": "sale",
            "title": "Verified Agent Test Home",
            "type": "Apartment",
            "price": 900000,
            "currency": "AED",
            "beds": 2,
            "baths": 2,
            "sqft": 950,
            "address": "Canal View Tower 2, Business Bay, Dubai",
            "city": "Dubai",
            "country": "AE",
        }],
    }
    no_consent = await async_client.post("/api/v1/imports/", json=batch, headers=agent)
    assert no_consent.status_code == 422, no_consent.text
    assert no_consent.json()["detail"]["code"] == "consent_basis_missing"
    async with TestSessionLocal() as session:
        assert (await session.execute(select(ListingImport))).scalars().all() == []
        assert (await session.execute(select(Listing))).scalars().all() == []

    batch["listings"][0]["source"]["consent"] = {"basis": "site_owner_confirmed"}
    imported = await async_client.post("/api/v1/imports/", json=batch, headers=agent)
    assert imported.status_code == 201, imported.text
    assert imported.json()["items_imported"] == 1
    listing_id = imported.json()["report"]["items"][0]["listing_id"]
    async with TestSessionLocal() as session:
        listing = await session.get(Listing, listing_id)
        assert listing is not None and listing.status == ListingStatus.DRAFT
        assert (await session.execute(select(ListingImport))).scalars().all()

    public_listings = await async_client.get("/api/v1/listings/", params={"page_size": 100})
    assert public_listings.status_code == 200, public_listings.text
    assert listing_id not in {item["id"] for item in public_listings.json()["results"]}


async def test_license_review_queue_requires_platform_admin(async_client: AsyncClient, seed_test_users):
    queue_url = "/api/v1/agents/admin/license-verification-queue"

    anonymous = await async_client.get(queue_url)
    owner = await async_client.get(
        queue_url,
        headers={"Authorization": f"Bearer {seed_test_users['owner']['token']}"},
    )

    assert anonymous.status_code == 401
    assert owner.status_code == 403


async def test_license_review_queue_excludes_self_and_only_returns_eligible_minimal_fields(
    async_client: AsyncClient, monkeypatch
):
    from datetime import datetime, timezone

    from app.models.agent_profile import AgentProfile
    from app.models.models import User

    admin = await _register_admin(async_client, monkeypatch, "agent.queue.admin@teyrano.example")
    admin_profile = await _create_profile(async_client, admin, "Admin's own profile")
    assert admin_profile.status_code == 201, admin_profile.text

    target = await _register(async_client, "agent.queue.target@teyrano.example")
    eligible = await _create_profile(async_client, target, "Eligible Agent")
    assert eligible.status_code == 201, eligible.text
    eligible_id = eligible.json()["id"]

    # Build edge cases directly so this test covers the database eligibility rule,
    # including whitespace-only submissions and inconsistent verification state.
    async with TestSessionLocal() as session:
        cases = [
            ("missing-number", None, "IN", False, None),
            ("blank-number", "   ", "IN", False, None),
            ("missing-country", "LIC-1", None, False, None),
            ("blank-country", "LIC-2", "  ", False, None),
            ("already-verified", "LIC-3", "IN", True, datetime.now(timezone.utc)),
            ("stale-verification-time", "LIC-4", "IN", False, datetime.now(timezone.utc)),
        ]
        for suffix, number, country, verified, verified_at in cases:
            user = User(
                email=f"agent.queue.{suffix}@teyrano.example",
                name=suffix,
                password_hash="unused-test-hash",
            )
            session.add(user)
            await session.flush()
            session.add(AgentProfile(
                user_id=user.id,
                display_name=suffix,
                license_number=number,
                license_country=country,
                license_verified=verified,
                verified_at=verified_at,
            ))
        await session.commit()

    response = await async_client.get(
        "/api/v1/agents/admin/license-verification-queue", headers=admin
    )

    assert response.status_code == 200, response.text
    rows = response.json()
    assert [row["agent_id"] for row in rows] == [eligible_id]
    assert rows[0] == {
        "agent_id": eligible_id,
        "display_name": "Eligible Agent",
        "license_number": "CLAIMED-123",
        "license_country": "IN",
        "license_state": None,
    }
    assert "user_id" not in rows[0]
    assert "email" not in rows[0]
    assert "bio" not in rows[0]
    assert "license_verified" not in rows[0]
    assert "verified_at" not in rows[0]


async def test_license_decision_audit_records_the_explicit_actor_and_evidence(
    async_client: AsyncClient, monkeypatch
):
    admin = await _register_admin(async_client, monkeypatch, "agent.review.audit-admin@teyrano.example")
    agent = await _register(async_client, "agent.review.audit-target@teyrano.example")
    profile = await _create_profile(async_client, agent, "Audit Target")
    assert profile.status_code == 201, profile.text

    approved = await async_client.post(
        REVIEW.format(agent_id=profile.json()["id"]),
        json=_review("approve", "audit-evidence-17", "Matched to regulator record"),
        headers=admin,
    )

    assert approved.status_code == 200, approved.text
    audit_id = approved.json()["audit_event_id"]
    async with TestSessionLocal() as session:
        event = await session.get(AuditLog, audit_id)
        assert event is not None
        assert event.user_id == approved.json()["actor_user_id"]
        assert event.action == "agent.license_verification.approved"
        assert event.metadata_info["decision"] == "approve"
        assert event.metadata_info["evidence_reference"] == "audit-evidence-17"
        assert event.metadata_info["reason"] == "Matched to regulator record"
        assert event.hash
