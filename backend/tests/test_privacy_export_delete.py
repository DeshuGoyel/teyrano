"""S21 — privacy self-service: take my data with me, and delete my account.

The claims this file has to earn, in the order the product makes them:

1. The export is *the rows the platform holds*, produced by the server, and it is
   downloadable. The console used to build a JSON in the browser from four
   endpoints and call it an export; that file said in its own text that chats,
   audit history and teammates' records were missing.
2. No secret rides along: password hashes, refresh-token hashes and integration
   credentials are excluded by a column whitelist, so a leaked export cannot
   mint a session.
3. The retention window is a behaviour, not a sentence: past ``expires_at`` the
   file is removed on the first read and the route answers 410.
4. Erasure needs the password again, cannot be stacked, cannot be executed before
   the grace period, and can be cancelled — after which the right is restored.
5. Erasure destroys the *identity* and every session, withdraws what the
   marketplace was showing, and keeps what a counterparty or the law depends on.
   The deal room, the audit rows and the tombstone are asserted side by side,
   because the interesting failure is either half of that sentence alone.
6. An operator executing for somebody else is attributed to the operator; the
   queue exposes no names, reasons or IPs and is admin-only.
"""
import json
import os
import uuid
from datetime import datetime, timedelta, timezone

import pytest
from httpx import AsyncClient
from sqlalchemy import func, select

from app.core.audit import verify_audit_chain
from app.core.config import settings
from app.core.security import verify_password
from app.models.agent_profile import AgentProfile, Mandate
from app.models.crm import Contact
from app.models.deal import DealParticipant, DealRoom, Offer
from app.models.models import (
    AuditLog,
    Document,
    Integration,
    Membership,
    Memory,
    RefreshToken,
    Report,
    RoleEnum,
    Task,
    User,
    Workspace,
)
from app.models.privacy import DeletionRequest, ExportJob
from app.models.property import Listing, ListingStatus, Property
from app.services.privacy import aware_dt
from tests.conftest import TestSessionLocal

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PRIV = "/api/v1/privacy"
WS = "/api/v1/workspaces"
PROPERTIES = "/api/v1/properties"
LISTINGS = "/api/v1/listings"
DEALS = "/api/v1/deals"
AGENTS = "/api/v1/agents"
CRM = "/api/v1/crm"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str, name: str = "Priya Seller") -> dict:
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": name, "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _me(client: AsyncClient, hdr: dict) -> dict:
    res = await client.get(f"{AUTH}/me", headers=hdr)
    assert res.status_code == 200, res.text
    return res.json()


async def _row(model, **filters):
    """One detached row straight from the database — what actually got written."""
    async with TestSessionLocal() as s:
        stmt = select(model)
        for key, value in filters.items():
            stmt = stmt.where(getattr(model, key) == value)
        return (await s.execute(stmt)).scalar_one_or_none()


async def _scalar(stmt) -> int:
    async with TestSessionLocal() as s:
        return (await s.execute(stmt)).scalar_one()


async def _own_workspace(client: AsyncClient, hdr: dict) -> str:
    """The personal workspace registration creates."""
    res = await client.get(WS, headers=hdr)
    assert res.status_code == 200, res.text
    return res.json()[0]["id"]


async def _request_deletion(client: AsyncClient, hdr: dict, **extra) -> dict:
    res = await client.post(
        f"{PRIV}/deletion", headers=hdr, json={"password": PW, "acknowledge": True, **extra}
    )
    assert res.status_code == 201, res.text
    return res.json()


async def _make_listing(client: AsyncClient, hdr: dict, city: str = "Pune") -> tuple:
    prop = await client.post(f"{PROPERTIES}/", headers=hdr, json={
        "title": "Serenity 2BHK", "address_line1": "7 Elm Lane", "city": city,
        "state_province": "MH", "postal_code": "411001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 2,
    })
    assert prop.status_code == 201, prop.text
    listing = await client.post(f"{LISTINGS}/", headers=hdr, json={
        "property_id": prop.json()["id"], "listing_type": "sale", "asking_price": 9000000,
    })
    assert listing.status_code == 201, listing.text
    return prop.json()["id"], listing.json()["id"]


# ---------------------------------------------------------------------------
# 1. Who may ask
# ---------------------------------------------------------------------------

async def test_privacy_routes_are_never_anonymous_or_cross_account(async_client: AsyncClient):
    for method, url, body in (
        ("POST", f"{PRIV}/exports", None),
        ("GET", f"{PRIV}/exports", None),
        ("GET", f"{PRIV}/deletion", None),
        ("POST", f"{PRIV}/deletion", {"password": PW, "acknowledge": True}),
        ("GET", f"{PRIV}/deletion-requests", None),
    ):
        res = await async_client.request(method, url, json=body)
        assert res.status_code == 401, f"{method} {url} -> {res.status_code}: {res.text}"

    alice = await _register(async_client, "px.xacc.alice@secmail.io")
    bob = await _register(async_client, "px.xacc.bob@secmail.io")
    job = (await async_client.post(f"{PRIV}/exports", headers=alice)).json()["id"]
    request = (await _request_deletion(async_client, bob))["id"]

    # Another member's ids read as absent, so the routes cannot be used to probe
    # which accounts exist or to reach someone else's copy of your data.
    for method, url in (
        ("GET", f"{PRIV}/exports/{job}"),
        ("GET", f"{PRIV}/exports/{job}/download"),
        ("DELETE", f"{PRIV}/exports/{job}"),
    ):
        assert (await async_client.request(method, url, headers=bob)).status_code == 404

    ghost = str(uuid.uuid4())
    assert (await async_client.get(f"{PRIV}/exports/{ghost}", headers=alice)).status_code == 404
    assert (await async_client.post(f"{PRIV}/deletion/{ghost}/cancel", headers=alice)).status_code == 404
    assert (await async_client.post(f"{PRIV}/deletion/{ghost}/execute", headers=alice)).status_code == 404
    # Nobody's id is taken from the caller either: bob's request is not alice's.
    assert (await async_client.post(f"{PRIV}/deletion/{request}/cancel", headers=alice)).status_code == 404


# ---------------------------------------------------------------------------
# 2. Export
# ---------------------------------------------------------------------------

async def test_export_snapshot_holds_the_accounts_own_rows_and_no_secrets(async_client: AsyncClient):
    hdr = await _register(async_client, "px.export@secmail.io", "Export Person")
    me = await _me(async_client, hdr)
    ws_id = await _own_workspace(async_client, hdr)
    prop_id, listing_id = await _make_listing(async_client, hdr)
    # R1: the export is core, but the memories it snapshots live behind the
    # optional 'memory' labs module. With the module off the route is not
    # registered, so seed only what this mode can actually create - and assert
    # the export says so honestly either way.
    memory_enabled = "memory" in frozenset(settings.LABS_MODULES)
    if memory_enabled:
        memory = await async_client.post(
            f"{WS}/{ws_id}/memory", headers=hdr,
            json={"key": "contact_channel", "value": "WhatsApp only, never calls"},
        )
        assert memory.status_code == 201, memory.text

    res = await async_client.post(f"{PRIV}/exports", headers=hdr)
    assert res.status_code == 201, res.text
    job = res.json()
    assert job["status"] == "completed", "assembled in-request, so it is born terminal"
    assert job["filename"] == f"teyrano-account-export-{me['id'][:8]}-{datetime.now(timezone.utc):%Y%m%d}.json"
    assert job["size_bytes"] > 0
    assert job["expires_at"]
    assert job["sections"]["listings_as_seller"] >= 1
    assert job["sections"]["properties"] >= 1

    listed = await async_client.get(f"{PRIV}/exports", headers=hdr)
    assert [row["id"] for row in listed.json()] == [job["id"]]

    download = await async_client.get(f"{PRIV}/exports/{job['id']}/download", headers=hdr)
    assert download.status_code == 200, download.text
    assert download.headers["content-type"].startswith("application/json")
    assert download.headers["content-disposition"].startswith(f'attachment; filename="{job["filename"]}"')

    payload = json.loads(download.text)
    assert payload["export_kind"] == "teyrano.account_snapshot"
    # Honest about the mechanism: there is no export worker in this build, so no
    # "queued"/"in_progress" state is claimed anywhere.
    assert payload["mode"] == "synchronous"
    assert payload["subject_user_id"] == me["id"]
    assert payload["sections"]["profile"][0]["email"] == me["email"]
    assert payload["sections"]["properties"][0]["city"] == "Pune"
    assert payload["sections"]["listings_as_seller"][0]["id"] == listing_id
    if memory_enabled:
        assert payload["sections"]["memories"][0]["value"] == "WhatsApp only, never calls"
    else:
        assert payload["sections"]["memories"] == [], \
            "with the labs module off the export must show an honest empty section"
    assert payload["row_counts"]["audit_log"] >= 2, "the audit trail is the account's own history"
    assert payload["total_rows"] == sum(payload["row_counts"].values())
    assert "chunks" not in payload["sections"]
    assert "designed to" not in download.text, "no unbuilt capability described in present tense"

    # Secrets are excluded by whitelist, not by luck: none of these columns is
    # ever named in an export field list.
    for absent in ("password_hash", "token_hash", "config_encrypted", "storage_path", "embedding", PW):
        assert absent not in download.text, absent


async def test_export_file_is_removed_once_the_retention_window_passes(async_client: AsyncClient):
    hdr = await _register(async_client, "px.expiry@secmail.io")
    job = (await async_client.post(f"{PRIV}/exports", headers=hdr)).json()
    path = (await _row(ExportJob, id=job["id"])).storage_path
    assert os.path.isfile(path)

    async with TestSessionLocal() as s:
        row = await s.get(ExportJob, job["id"])
        row.expires_at = datetime.now(timezone.utc) - timedelta(days=1)
        await s.commit()

    gone = await async_client.get(f"{PRIV}/exports/{job['id']}/download", headers=hdr)
    assert gone.status_code == 410, gone.text
    assert "retention window" in gone.json()["detail"]
    assert not os.path.isfile(path), "the PII copy really leaves the disk"
    after = await _row(ExportJob, id=job["id"])
    assert after.storage_path is None
    assert "Removed after" in after.error
    # The receipt outlives the file: it is the record that the right was served.
    assert (await async_client.get(f"{PRIV}/exports/{job['id']}", headers=hdr)).status_code == 200
    user_id = (await _me(async_client, hdr))["id"]
    expired = await _row(AuditLog, user_id=user_id, action="privacy.export_expired")
    assert expired is not None, "the removal is on the trail, not just on the disk"


async def test_export_can_be_withdrawn_before_it_expires(async_client: AsyncClient):
    hdr = await _register(async_client, "px.withdraw@secmail.io")
    job = (await async_client.post(f"{PRIV}/exports", headers=hdr)).json()
    path = (await _row(ExportJob, id=job["id"])).storage_path

    res = await async_client.delete(f"{PRIV}/exports/{job['id']}", headers=hdr)
    assert res.status_code == 200, res.text
    assert res.json()["file_removed"] is True
    assert not os.path.isfile(path)
    assert await _row(ExportJob, id=job["id"]) is None
    assert (await async_client.get(f"{PRIV}/exports/{job['id']}", headers=hdr)).status_code == 404


async def test_missing_export_file_is_a_storage_fault_not_an_empty_export(async_client: AsyncClient):
    hdr = await _register(async_client, "px.storagefault@secmail.io")
    job = (await async_client.post(f"{PRIV}/exports", headers=hdr)).json()
    path = (await _row(ExportJob, id=job["id"])).storage_path
    os.remove(path)  # the row says completed; the object store lost the bytes

    res = await async_client.get(f"{PRIV}/exports/{job['id']}/download", headers=hdr)
    assert res.status_code == 503, res.text
    assert "not available from storage" in res.json()["detail"]


# ---------------------------------------------------------------------------
# 3. Deletion: the gate, the window, the way back out
# ---------------------------------------------------------------------------

async def test_deletion_requires_the_password_again(async_client: AsyncClient):
    hdr = await _register(async_client, "px.pw@secmail.io")
    me = await _me(async_client, hdr)

    wrong = await async_client.post(
        f"{PRIV}/deletion", headers=hdr, json={"password": "WrongPass999!", "acknowledge": True}
    )
    assert wrong.status_code == 401, wrong.text
    assert await _row(DeletionRequest, user_id=me["id"]) is None

    # The denial is audited — without a copy of what was typed.
    rows = await _scalar(select(func.count(AuditLog.id)).where(
        AuditLog.user_id == me["id"], AuditLog.action == "privacy.deletion_request_denied"
    ))
    assert rows == 1
    denial = await _row(AuditLog, user_id=me["id"], action="privacy.deletion_request_denied")
    assert "WrongPass999!" not in json.dumps([denial.metadata_info, denial.entity])

    # The password is not optional, and the acknowledgement is not decoration.
    assert (await async_client.post(f"{PRIV}/deletion", headers=hdr, json={"acknowledge": True})).status_code == 422
    assert (await async_client.post(
        f"{PRIV}/deletion", headers=hdr, json={"password": PW, "acknowledge": False}
    )).status_code == 422
    assert (await async_client.post(
        f"{PRIV}/deletion", headers=hdr, json={"password": PW, "acknowledge": True, "reason": "x" * 501}
    )).status_code == 422

    ok = await async_client.post(
        f"{PRIV}/deletion", headers=hdr,
        json={"password": PW, "acknowledge": True, "reason": "moving off the platform"},
    )
    assert ok.status_code == 201, ok.text
    body = ok.json()
    assert body["status"] == "pending"
    # Written once, stripped at erasure, never echoed to a caller.
    assert "reason" not in body and "ip" not in body and "user_id" not in body
    assert (await _row(DeletionRequest, id=body["id"])).reason == "moving off the platform"


async def test_grace_period_blocks_erasure_and_cancel_reopens_the_right(async_client: AsyncClient):
    hdr = await _register(async_client, "px.grace@secmail.io")
    record = await _request_deletion(async_client, hdr)
    eligible = aware_dt(datetime.fromisoformat(record["eligible_at"]))
    window = eligible - datetime.now(timezone.utc)
    assert timedelta(days=29) < window < timedelta(days=31), record["eligible_at"]

    # The clock is not restartable or extendable by whoever reaches it first.
    stack = await async_client.post(
        f"{PRIV}/deletion", headers=hdr, json={"password": PW, "acknowledge": True}
    )
    assert stack.status_code == 409, stack.text

    early = await async_client.post(f"{PRIV}/deletion/{record['id']}/execute", headers=hdr)
    assert early.status_code == 409, early.text
    assert "grace period has not ended" in early.json()["detail"]

    status_res = await async_client.get(f"{PRIV}/deletion", headers=hdr)
    assert status_res.status_code == 200, status_res.text
    snapshot = status_res.json()
    assert snapshot["grace_days"] == settings.ACCOUNT_DELETION_GRACE_DAYS
    assert snapshot["export_retention_days"] == settings.EXPORT_RETENTION_DAYS
    assert snapshot["erased"] is False
    assert snapshot["pending"]["id"] == record["id"]
    # What deletion will NOT remove is told to the member here, not hidden in a
    # policy page — and the retention claims the code actually implements.
    retained = " ".join(snapshot["retained_after_deletion"])
    for promised in ("Deal rooms", "Escrow", "audit chain", "Wallet"):
        assert promised.lower() in retained.lower(), promised

    cancelled = await async_client.post(f"{PRIV}/deletion/{record['id']}/cancel", headers=hdr)
    assert cancelled.status_code == 200, cancelled.text
    assert cancelled.json()["status"] == "cancelled"
    assert cancelled.json()["cancelled_at"]
    assert (await async_client.post(
        f"{PRIV}/deletion/{record['id']}/cancel", headers=hdr
    )).status_code == 409
    assert (await async_client.post(
        f"{PRIV}/deletion/{record['id']}/execute", headers=hdr
    )).status_code == 409, "a withdrawn request is not executable"

    # The right is restored, and a fresh window starts.
    again = await _request_deletion(async_client, hdr)
    assert again["id"] != record["id"] and again["status"] == "pending"
    assert (await async_client.get(f"{PRIV}/deletion", headers=hdr)).json()["pending"]["id"] == again["id"]


# ---------------------------------------------------------------------------
# 4. Erasure
# ---------------------------------------------------------------------------

async def test_erasure_strips_identity_and_kills_every_session(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "ACCOUNT_DELETION_GRACE_DAYS", 0)
    email = "px.erase@secmail.io"
    hdr = await _register(async_client, email, "Erase Me")
    me = await _me(async_client, hdr)
    ws_id = await _own_workspace(async_client, hdr)
    await async_client.post(f"{WS}/{ws_id}/memory", headers=hdr, json={"key": "k", "value": "v"})
    job = (await async_client.post(f"{PRIV}/exports", headers=hdr)).json()
    export_path = (await _row(ExportJob, id=job["id"])).storage_path
    record = await _request_deletion(async_client, hdr, reason="leaving the platform")

    out = await async_client.post(f"{PRIV}/deletion/{record['id']}/execute", headers=hdr)
    assert out.status_code == 200, out.text
    body = out.json()
    assert body["status"] == "completed"
    assert body["request_id"] == record["id"]
    assert body["scope"]["memberships_removed"] >= 1
    assert body["scope"]["sessions_revoked"] >= 1, "the receipt says what was revoked"
    assert "revoked" in body["message"]

    # A still-valid bearer token is refused: deletion takes effect now, not at
    # JWT expiry.
    assert (await async_client.get(f"{AUTH}/me", headers=hdr)).status_code == 401
    assert (await async_client.post(f"{AUTH}/login", json={"email": email, "password": PW})).status_code == 401

    user = await _row(User, id=me["id"])
    assert user is not None, "the row is a tombstone, not an empty hole"
    assert user.erased_at is not None
    assert user.email.endswith("@erased.invalid") and "px.erase" not in user.email
    assert user.name == "Deleted user" and user.phone is None
    assert verify_password(PW, user.password_hash) is False
    assert user.password_reset_token_hash is None and user.password_reset_expires_at is None
    assert user.locked_until is None

    assert await _scalar(select(func.count(RefreshToken.id)).where(RefreshToken.user_id == me["id"])) == 0
    assert await _row(Memory, user_id=me["id"]) is None
    assert await _row(ExportJob, user_id=me["id"]) is None
    assert not os.path.isfile(export_path), "no export copy may outlive the person"

    # Proof the right was honoured stays; the free text and the requester IP do not.
    stored = await _row(DeletionRequest, id=record["id"])
    assert stored.status.value == "completed" and stored.reason is None and stored.ip is None
    assert stored.scope["erased_at"]

    # Erasing twice is not a thing.
    assert (await async_client.post(
        f"{PRIV}/deletion/{record['id']}/execute", headers=hdr
    )).status_code == 401


async def test_erasure_withdraws_public_rows_and_keeps_the_counterpartys_record(
    async_client: AsyncClient, monkeypatch
):
    monkeypatch.setattr(settings, "ACCOUNT_DELETION_GRACE_DAYS", 0)
    # Only a platform admin may publish a listing that has no verification
    # evidence yet, so the fixture is made one to reach the ACTIVE state honestly.
    monkeypatch.setattr(settings, "BOOTSTRAP_ADMIN_EMAILS", ["px.seller@secmail.io"])
    seller = await _register(async_client, "px.seller@secmail.io", "Ravi Seller")
    seller_id = (await _me(async_client, seller))["id"]
    assert (await _me(async_client, seller))["is_admin"] is True

    prop_id, listing_id = await _make_listing(async_client, seller)
    live = await async_client.post(f"{LISTINGS}/{listing_id}/go-live", headers=seller)
    assert live.status_code == 200, live.text
    assert live.json()["status"] == "active"

    profile = await async_client.post(f"{AGENTS}/profile", headers=seller, json={
        "display_name": "Ravi Brokerage", "license_number": "MHRA123", "service_areas": ["Pune"],
    })
    assert profile.status_code == 201, profile.text
    agent_id = profile.json()["id"]

    contact = await async_client.post(f"{CRM}/contacts", headers=seller, json={
        "first_name": "Gita", "last_name": "Buyer", "email": "gita@elsewhere.io",
        "phone": "+919000000000", "contact_type": "buyer",
    })
    assert contact.status_code == 201, contact.text

    # A counterparty with a live deal on this seller's listing.
    monkeypatch.setattr(settings, "BOOTSTRAP_ADMIN_EMAILS", [])
    buyer = await _register(async_client, "px.buyer@secmail.io", "Ana Buyer")
    offer = await async_client.post(f"{DEALS}/offers", headers=buyer, json={
        "listing_id": listing_id, "offer_amount": 8800000,
    })
    assert offer.status_code == 201, offer.text
    accepted = await async_client.put(
        f"{DEALS}/offers/{offer.json()['id']}/respond?accept=true", headers=seller
    )
    assert accepted.status_code == 200, accepted.text
    room = await async_client.post(f"{DEALS}/rooms", headers=buyer, json={
        "listing_id": listing_id, "offer_id": offer.json()["id"],
    })
    assert room.status_code == 201, room.text
    room_id = room.json()["id"]

    in_search = await async_client.get(f"{LISTINGS}/", params={"city": "Pune"})
    assert listing_id in [row["id"] for row in in_search.json()["results"]]
    assert agent_id in [row["id"] for row in (await async_client.get(f"{AGENTS}/search")).json()]

    record = await _request_deletion(async_client, seller)
    out = await async_client.post(f"{PRIV}/deletion/{record['id']}/execute", headers=seller)
    assert out.status_code == 200, out.text
    scope = out.json()["scope"]
    assert scope["listings_withdrawn"] == 1 and scope["properties_anonymised"] == 1
    assert scope["contacts_anonymised"] == 1 and scope["agent_profile_anonymised"] == 1

    # The marketplace stops showing them.
    withdrawn = await _row(Listing, id=listing_id)
    assert withdrawn.status == ListingStatus.WITHDRAWN
    assert withdrawn.ai_description is None and withdrawn.promotion_bid == 0.0
    after_search = await async_client.get(f"{LISTINGS}/", params={"city": "Pune"})
    assert listing_id not in [row["id"] for row in after_search.json()["results"]]
    assert agent_id not in [row["id"] for row in (await async_client.get(f"{AGENTS}/search")).json()]
    agent_row = await _row(AgentProfile, id=agent_id)
    assert agent_row.is_active is False
    # The licence was verified against this person. With the person gone, keeping
    # the flag would advertise a guarantee nothing backs.
    assert agent_row.license_verified is False and agent_row.license_number is None

    # The counterparty's deal is intact and still readable by them.
    assert (await async_client.get(f"{DEALS}/rooms/{room_id}", headers=buyer)).status_code == 200
    kept_room = await _row(DealRoom, id=room_id)
    assert kept_room.seller_id == seller_id, "the deal keeps its other half"
    assert await _row(Offer, id=offer.json()["id"]) is not None
    assert (await _row(Offer, id=offer.json()["id"])).status.value == "accepted", "history is not rewritten"
    assert await _row(DealParticipant, user_id=seller_id) is None, "their seat at the table is removed"

    # Third-party PII in the seller's CRM must not outlive the seller either.
    kept_contact = await _row(Contact, id=contact.json()["id"])
    assert kept_contact is not None
    assert kept_contact.first_name == "Erased contact"
    assert kept_contact.email is None and kept_contact.phone is None

    # Property facts other people rely on stay; the seller's own prose goes.
    home = await _row(Property, id=prop_id)
    assert home is not None and home.city == "Pune", "registry facts outlive the seller"

    # Cross-tenant power does not survive the account that held it.
    assert (await _row(User, id=seller_id)).is_admin is False


async def test_private_workspace_is_emptied_and_shared_one_is_handed_on(
    async_client: AsyncClient, monkeypatch
):
    monkeypatch.setattr(settings, "ACCOUNT_DELETION_GRACE_DAYS", 0)
    owner = await _register(async_client, "px.ws.owner@secmail.io", "Broker Owner")
    peer = await _register(async_client, "px.ws.peer@secmail.io", "Teammate")
    owner_id = (await _me(async_client, owner))["id"]
    peer_id = (await _me(async_client, peer))["id"]

    shared, private = Workspace(name="Shared Brokerage", owner_id=owner_id), None
    async with TestSessionLocal() as s:
        s.add(shared)
        await s.flush()
        s.add(Membership(workspace_id=shared.id, user_id=peer_id, role=RoleEnum.EDITOR))
        # The owner's own shared-workspace content, plus a private workspace
        # nobody else is in, with a document whose bytes are on disk.
        s.add(Document(workspace_id=shared.id, title="team playbook", type="md", status="indexed"))
        private = Workspace(name="Private Notes", owner_id=owner_id)
        s.add(private)
        await s.flush()
        s.add(Membership(workspace_id=private.id, user_id=owner_id, role=RoleEnum.OWNER))
        s.add_all([
            Document(workspace_id=private.id, title="my draft", type="md", status="indexed"),
            Task(workspace_id=private.id, title="chase bank"),
            Report(workspace_id=private.id, type="summary", content="text"),
            Integration(workspace_id=private.id, provider="n8n"),
        ])
        await s.commit()
        shared_id, private_id = shared.id, private.id

    files_before = await _scalar(select(func.count(Document.id)).where(Document.workspace_id == private_id))
    assert files_before == 1

    record = await _request_deletion(async_client, owner)
    out = await async_client.post(f"{PRIV}/deletion/{record['id']}/execute", headers=owner)
    assert out.status_code == 200, out.text
    scope = out.json()["scope"]
    assert scope["workspaces_emptied"] >= 1
    assert scope["documents_deleted"] >= 1
    assert scope["integrations_removed"] == 1, "counted before the delete, so the receipt is real"

    # The shared container is handed to a member who is still there: the team's
    # knowledge base and its documents survive the departure of its owner.
    kept = await _row(Workspace, id=shared_id)
    assert kept.owner_id == peer_id and kept.name == "Shared Brokerage"
    shared_doc = await _row(Document, workspace_id=shared_id)
    assert shared_doc is not None and shared_doc.title == "team playbook"
    assert (await async_client.get(WS, headers=peer)).status_code == 200

    # The private one is emptied, and the row itself stays as a named husk:
    # ledger and verification rows are anchored to workspace ids.
    husk = await _row(Workspace, id=private_id)
    assert husk.name == "Deleted workspace" and husk.owner_id == owner_id
    assert await _scalar(select(func.count(Document.id)).where(Document.workspace_id == private_id)) == 0
    assert await _row(Task, workspace_id=private_id) is None
    assert await _row(Report, workspace_id=private_id) is None
    assert await _row(Integration, workspace_id=private_id) is None

    # Memberships are the personal link and go; the teammate's own does not.
    assert await _row(Membership, user_id=owner_id) is None
    assert await _row(Membership, user_id=peer_id, workspace_id=shared_id) is not None


async def test_mandates_are_revoked_and_open_offers_withdrawn(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "ACCOUNT_DELETION_GRACE_DAYS", 0)
    seller = await _register(async_client, "px.mand.seller@secmail.io", "Mandate Seller")
    seller_id = (await _me(async_client, seller))["id"]
    agent = await _register(async_client, "px.mand.agent@secmail.io", "Mandate Agent")
    agent_prof = await async_client.post(f"{AGENTS}/profile", headers=agent, json={"display_name": "M Agent"})
    agent_id = agent_prof.json()["id"]
    prop_id, listing_id = await _make_listing(async_client, seller)
    from tests.listing_fixtures import activate_listing_fixture
    await activate_listing_fixture(listing_id)
    granted = await async_client.post(f"{AGENTS}/mandates", headers=seller, json={
        "property_id": prop_id, "agent_id": agent_id, "mandate_type": "exclusive",
        "valid_until": "2030-01-01T00:00:00Z",
    })
    assert granted.status_code == 201, granted.text

    buyer = await _register(async_client, "px.mand.buyer@secmail.io", "Waiting Buyer")
    offer = await async_client.post(f"{DEALS}/offers", headers=buyer, json={
        "listing_id": listing_id, "offer_amount": 8000000,
    })
    assert offer.status_code == 201, offer.text

    record = await _request_deletion(async_client, seller)
    out = await async_client.post(f"{PRIV}/deletion/{record['id']}/execute", headers=seller)
    assert out.status_code == 200, out.text
    scope = out.json()["scope"]
    # An exclusive mandate authorises an agent to act for a person who no longer
    # exists, so it is revoked. The buyer's offer is not the seller's record to
    # rewrite, and the platform does not touch it.
    assert scope["mandates_revoked"] == 1
    assert scope["offers_withdrawn"] == 0
    assert (await _row(Mandate, id=granted.json()["id"])).status.value == "revoked"
    assert (await _row(Offer, id=offer.json()["id"])).status.value == "pending"

    buyer_record = await _request_deletion(async_client, buyer)
    buyer_scope = (await async_client.post(
        f"{PRIV}/deletion/{buyer_record['id']}/execute", headers=buyer
    )).json()["scope"]
    # Now the party who made the bid is gone: an open money instruction from
    # nobody must not keep binding a seller.
    assert buyer_scope["offers_withdrawn"] == 1
    assert (await _row(Offer, id=offer.json()["id"])).status.value == "withdrawn"
    # Nobody else is collateral: the agent keeps their storefront (the mandate
    # was revoked, not their licence), and the seller stays exactly as erased.
    assert (await _row(AgentProfile, id=agent_id)).is_active is True
    assert (await _row(User, id=seller_id)).erased_at is not None


# ---------------------------------------------------------------------------
# 5. The operator side
# ---------------------------------------------------------------------------

async def test_operator_queue_is_admin_only_and_executes_on_behalf_of(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "ACCOUNT_DELETION_GRACE_DAYS", 0)
    member = await _register(async_client, "px.queue.member@secmail.io", "Queue Member")
    member_id = (await _me(async_client, member))["id"]
    assert (await async_client.get(f"{PRIV}/deletion-requests", headers=member)).status_code == 403

    record = await _request_deletion(async_client, member, reason="court ordered erasure")

    monkeypatch.setattr(settings, "BOOTSTRAP_ADMIN_EMAILS", ["px.operator@secmail.io"])
    operator = await _register(async_client, "px.operator@secmail.io", "Ops")
    operator_id = (await _me(async_client, operator))["id"]
    monkeypatch.setattr(settings, "BOOTSTRAP_ADMIN_EMAILS", [])

    queue = await async_client.get(f"{PRIV}/deletion-requests", headers=operator)
    assert queue.status_code == 200, queue.text
    rows = queue.json()
    assert [row["id"] for row in rows] == [record["id"]]
    assert "court ordered erasure" not in queue.text
    for row in rows:
        assert "reason" not in row and "ip" not in row and "user_id" not in row

    # A stranger who is not the holder and not an operator cannot execute it.
    stranger = await _register(async_client, "px.queue.stranger@secmail.io")
    assert (await async_client.post(
        f"{PRIV}/deletion/{record['id']}/execute", headers=stranger
    )).status_code == 403

    out = await async_client.post(f"{PRIV}/deletion/{record['id']}/execute", headers=operator)
    assert out.status_code == 200, out.text

    # Attribution is the whole point of an append-only trail: the actor is the
    # operator, and the erased account is named as the subject.
    audit = await _row(AuditLog, action="privacy.account_erased")
    assert audit.user_id == operator_id
    assert audit.metadata_info["subject_user_id"] == member_id
    assert audit.metadata_info["by_operator"] is True
    assert (await _row(DeletionRequest, id=record["id"])).executed_by == operator_id
    assert (await _row(User, id=member_id)).erased_at is not None
    assert (await async_client.get(f"{AUTH}/me", headers=member)).status_code == 401

    # The queue drains: a completed request is not pending work.
    assert (await async_client.get(f"{PRIV}/deletion-requests", headers=operator)).json() == []


async def test_privacy_events_do_not_break_the_audit_chain(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "ACCOUNT_DELETION_GRACE_DAYS", 0)
    hdr = await _register(async_client, "px.chain@secmail.io", "Chain Check")
    me = await _me(async_client, hdr)
    await async_client.post(f"{PRIV}/exports", headers=hdr)
    record = await _request_deletion(async_client, hdr)
    await async_client.get(f"{PRIV}/deletion", headers=hdr)
    await async_client.post(f"{PRIV}/deletion/{record['id']}/cancel", headers=hdr)
    record = await _request_deletion(async_client, hdr)
    assert (await async_client.post(
        f"{PRIV}/deletion/{record['id']}/execute", headers=hdr
    )).status_code == 200

    async with TestSessionLocal() as s:
        result = await verify_audit_chain(s)
        assert result["ok"] is True, result
        actions = set((await s.execute(
            select(AuditLog.action).where(AuditLog.user_id == me["id"])
        )).scalars().all())

    for expected in (
        "privacy.export_created", "privacy.deletion_requested",
        "privacy.deletion_cancelled", "privacy.account_erased",
    ):
        assert expected in actions, expected

    # The chain covers the actor id, so erasure must not rewrite history: the
    # rows written before the erasure still carry the original id.
    before = await _row(AuditLog, user_id=me["id"], action="privacy.export_created")
    assert before is not None and before.user_id == me["id"]
