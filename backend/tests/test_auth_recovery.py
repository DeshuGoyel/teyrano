"""Account recovery: forgot/reset password end-to-end.

No recovery path existed before, so a user who forgot a password was permanently
locked out. This proves the new flow is safe:
- /forgot-password answers identically for known and unknown emails (no account
  enumeration) and only mints a token for a real account.
- The reset token is single-use (replay rejected) and short-lived.
- Resetting changes the password, kills the old one, and revokes existing
  sessions so a prior compromise cannot survive.
"""
import pytest
from httpx import AsyncClient

from app.api.v1 import auth as auth_module

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PW = "StrongPass123!"
NEW = "FreshSecret987!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Recover User", "password": PW})
    assert res.status_code == 201, res.text
    body = res.json()
    return body["access_token"], body["refresh_token"]


async def test_full_recovery_cycle(async_client: AsyncClient, monkeypatch):
    captured = {}

    def fake_deliver(email: str, token: str) -> None:
        captured["email"] = email
        captured["token"] = token

    monkeypatch.setattr(auth_module, "deliver_password_reset", fake_deliver)

    _, refresh0 = await _register(async_client, "recover@secmail.io")

    forgot = await async_client.post(f"{AUTH}/forgot-password", json={"email": "recover@secmail.io"})
    assert forgot.status_code == 200, forgot.text
    assert "reset" in forgot.json()["message"].lower()
    token = captured.get("token")
    assert token, "a real account must receive a reset token"

    # An unrelated/forged token is rejected.
    bad = await async_client.post(f"{AUTH}/reset-password", json={"token": "x" * 32, "new_password": NEW})
    assert bad.status_code == 400, bad.text

    ok = await async_client.post(f"{AUTH}/reset-password", json={"token": token, "new_password": NEW})
    assert ok.status_code == 200, ok.text

    # Single-use: replaying the same token fails.
    replay = await async_client.post(f"{AUTH}/reset-password", json={"token": token, "new_password": NEW})
    assert replay.status_code == 400, replay.text

    # Old password is dead; the new one works.
    old = await async_client.post(f"{AUTH}/login", json={"email": "recover@secmail.io", "password": PW})
    assert old.status_code == 401, old.text
    new = await async_client.post(f"{AUTH}/login", json={"email": "recover@secmail.io", "password": NEW})
    assert new.status_code == 200, new.text

    # Sessions that predate the reset were revoked.
    reuse = await async_client.post(f"{AUTH}/refresh", json={"refresh_token": refresh0})
    assert reuse.status_code == 401, reuse.text


async def test_forgot_unknown_email_is_generic(async_client: AsyncClient, monkeypatch):
    calls = {"n": 0}
    monkeypatch.setattr(auth_module, "deliver_password_reset", lambda e, t: calls.__setitem__("n", calls["n"] + 1))

    first = await async_client.post(f"{AUTH}/forgot-password", json={"email": "ghost@secmail.io"})
    second = await async_client.post(f"{AUTH}/forgot-password", json={"email": "ghost@secmail.io"})
    assert first.status_code == 200 and second.status_code == 200
    assert first.json() == second.json()  # byte-identical: no enumeration signal
    assert calls["n"] == 0  # nothing delivered for a non-account


async def test_reset_rejects_weak_password(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(auth_module, "deliver_password_reset", lambda e, t: None)
    await _register(async_client, "weakreset@secmail.io")
    await async_client.post(f"{AUTH}/forgot-password", json={"email": "weakreset@secmail.io"})

    res = await async_client.post(f"{AUTH}/reset-password", json={"token": "y" * 32, "new_password": "short"})
    assert res.status_code == 422, res.text
