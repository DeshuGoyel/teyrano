"""Market-readiness tests for the hardened auth stack: refresh-token rotation
with theft detection, brute-force lockout, password policy, profile updates
and session revocation."""
import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.core.security import hash_refresh_token
from app.models.models import RefreshToken

pytestmark = pytest.mark.asyncio

BASE = "/api/v1/auth"
PW = "StrongPass123!"


async def register(client: AsyncClient, email="sec@secmail.io", password=PW, name="Sec User"):
    return await client.post(f"{BASE}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": name, "password": password})


async def test_register_returns_access_and_refresh_pair(async_client: AsyncClient):
    res = await register(async_client)
    assert res.status_code == 201
    data = res.json()
    assert data["access_token"] and data["refresh_token"]
    assert data["token_type"] == "bearer"

    me = await async_client.get(
        f"{BASE}/me", headers={"Authorization": f"Bearer {data['access_token']}"}
    )
    assert me.status_code == 200
    assert me.json()["email"] == "sec@secmail.io"


async def test_refresh_rotates_and_detects_reuse(async_client: AsyncClient):
    data = (await register(async_client, email="rot@secmail.io")).json()
    first_refresh = data["refresh_token"]
    independent = await async_client.post(
        f"{BASE}/login", json={"email": "rot@secmail.io", "password": PW}
    )
    assert independent.status_code == 200

    rotated = await async_client.post(f"{BASE}/refresh", json={"refresh_token": first_refresh})
    assert rotated.status_code == 200
    new_pair = rotated.json()
    assert new_pair["refresh_token"] != first_refresh
    async with AsyncSessionLocal() as db:
        old_row = await db.scalar(
            select(RefreshToken).where(RefreshToken.token_hash == hash_refresh_token(first_refresh))
        )
        replacement = await db.scalar(
            select(RefreshToken).where(RefreshToken.token_hash == hash_refresh_token(new_pair["refresh_token"]))
        )
        assert old_row is not None and replacement is not None
        assert old_row.replaced_by_id == replacement.id

    # Replaying the already-rotated token must fail...
    replay = await async_client.post(f"{BASE}/refresh", json={"refresh_token": first_refresh})
    assert replay.status_code == 401
    # ...and theft detection must have revoked the whole family, so even the
    # legitimately issued replacement and other active sessions are now dead.
    stolen = await async_client.post(f"{BASE}/refresh", json={"refresh_token": new_pair["refresh_token"]})
    assert stolen.status_code == 401
    other_dead = await async_client.post(
        f"{BASE}/refresh", json={"refresh_token": independent.json()["refresh_token"]}
    )
    assert other_dead.status_code == 401


async def test_expired_refresh_is_rejected_without_revoking_a_new_session(
    async_client: AsyncClient, monkeypatch
):
    monkeypatch.setattr(settings, "REFRESH_TOKEN_EXPIRE_DAYS", -1)
    expired = await register(async_client, email="expiry@secmail.io")
    monkeypatch.setattr(settings, "REFRESH_TOKEN_EXPIRE_DAYS", 30)
    active = await async_client.post(
        f"{BASE}/login", json={"email": "expiry@secmail.io", "password": PW}
    )
    assert active.status_code == 200

    rejected = await async_client.post(
        f"{BASE}/refresh", json={"refresh_token": expired.json()["refresh_token"]}
    )
    assert rejected.status_code == 401
    still_active = await async_client.post(
        f"{BASE}/refresh", json={"refresh_token": active.json()["refresh_token"]}
    )
    assert still_active.status_code == 200


async def test_refresh_token_is_not_an_access_token(async_client: AsyncClient):
    data = (await register(async_client, email="mix@secmail.io")).json()
    me = await async_client.get(
        f"{BASE}/me", headers={"Authorization": f"Bearer {data['refresh_token']}"}
    )
    assert me.status_code == 401


async def test_login_lockout_after_repeated_failures(async_client: AsyncClient):
    await register(async_client, email="lock@secmail.io")
    last = None
    for i in range(4):
        last = await async_client.post(
            f"{BASE}/login", json={"email": "lock@secmail.io", "password": "WrongPass123!"}
        )
        assert last.status_code == 401, f"attempt {i + 1} should be a plain 401"
    # 5th failure trips the lockout (LOGIN_MAX_FAILED_ATTEMPTS = 5)
    last = await async_client.post(
        f"{BASE}/login", json={"email": "lock@secmail.io", "password": "WrongPass123!"}
    )
    assert last.status_code == 423
    # Even the correct password is refused while locked
    good = await async_client.post(
        f"{BASE}/login", json={"email": "lock@secmail.io", "password": PW}
    )
    assert good.status_code == 423


async def test_successful_login_resets_failure_counter(async_client: AsyncClient):
    await register(async_client, email="reset@secmail.io")
    for _ in range(3):
        await async_client.post(
            f"{BASE}/login", json={"email": "reset@secmail.io", "password": "WrongPass123!"}
        )
    ok = await async_client.post(
        f"{BASE}/login", json={"email": "reset@secmail.io", "password": PW}
    )
    assert ok.status_code == 200
    # Counter was cleared: 3 more failures must not lock (needs 5 in a row)
    for _ in range(3):
        bad = await async_client.post(
            f"{BASE}/login", json={"email": "reset@secmail.io", "password": "WrongPass123!"}
        )
        assert bad.status_code == 401


@pytest.mark.parametrize(
    "weak",
    ["short1A", "alllowercaseandlong", "ALLUPPERANDLONG", "12345678901234"],
)
async def test_password_policy_rejects_weak(async_client: AsyncClient, weak: str):
    res = await register(async_client, email="weak@secmail.io", password=weak)
    assert res.status_code == 422


async def test_change_password_revokes_other_sessions(async_client: AsyncClient):
    data = (await register(async_client, email="chg@secmail.io")).json()
    headers = {"Authorization": f"Bearer {data['access_token']}"}

    res = await async_client.post(
        f"{BASE}/change-password",
        json={"current_password": "NotThePass123!", "new_password": "NewStrong456!"},
        headers=headers,
    )
    assert res.status_code == 401

    res = await async_client.post(
        f"{BASE}/change-password",
        json={"current_password": PW, "new_password": "NewStrong456!"},
        headers=headers,
    )
    assert res.status_code == 200

    # Old password no longer works; new one does
    old = await async_client.post(
        f"{BASE}/login", json={"email": "chg@secmail.io", "password": PW}
    )
    assert old.status_code == 401
    new = await async_client.post(
        f"{BASE}/login", json={"email": "chg@secmail.io", "password": "NewStrong456!"}
    )
    assert new.status_code == 200

    # Pre-change refresh session was revoked
    stale = await async_client.post(f"{BASE}/refresh", json={"refresh_token": data["refresh_token"]})
    assert stale.status_code == 401


async def test_profile_update_and_sessions(async_client: AsyncClient):
    data = (await register(async_client, email="prof@secmail.io")).json()
    headers = {"Authorization": f"Bearer {data['access_token']}"}

    res = await async_client.patch(
        f"{BASE}/me", json={"name": "Renamed User", "phone": "+971501234567"}, headers=headers
    )
    assert res.status_code == 200
    assert res.json()["name"] == "Renamed User"
    assert res.json()["phone"] == "+971501234567"

    sessions = await async_client.get(f"{BASE}/sessions", headers=headers)
    assert sessions.status_code == 200
    assert len(sessions.json()) >= 1

    # Logout revokes the session; refresh afterwards fails
    out = await async_client.post(
        f"{BASE}/logout", json={"refresh_token": data["refresh_token"]}, headers=headers
    )
    assert out.status_code == 200
    dead = await async_client.post(f"{BASE}/refresh", json={"refresh_token": data["refresh_token"]})
    assert dead.status_code == 401


async def test_revoked_token_reuse_does_not_kill_a_later_login(async_client: AsyncClient):
    first = await register(async_client, email="logout-reuse@secmail.io")
    first_headers = {"Authorization": f"Bearer {first.json()['access_token']}"}
    logged_out = await async_client.post(
        f"{BASE}/logout",
        json={"refresh_token": first.json()["refresh_token"]},
        headers=first_headers,
    )
    assert logged_out.status_code == 200

    later = await async_client.post(
        f"{BASE}/login", json={"email": "logout-reuse@secmail.io", "password": PW}
    )
    assert later.status_code == 200
    stale_reuse = await async_client.post(
        f"{BASE}/refresh", json={"refresh_token": first.json()["refresh_token"]}
    )
    assert stale_reuse.status_code == 401
    live = await async_client.post(
        f"{BASE}/refresh", json={"refresh_token": later.json()["refresh_token"]}
    )
    assert live.status_code == 200
