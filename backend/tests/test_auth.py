import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register_and_login_flow(async_client: AsyncClient):
    # 1. Register new user
    reg_payload = {
        "accepted_terms": True, "accepted_privacy_notice": True,
        "email": "freshuser@teyrano.example",
        "name": "Fresh User",
        "password": "StrongPassword123!",
    }
    res = await async_client.post("/api/v1/auth/register", json=reg_payload)
    assert res.status_code == 201
    data = res.json()
    assert "access_token" in data
    token = data["access_token"]

    # 2. Get /me
    me_res = await async_client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    me_data = me_res.json()
    assert me_data["email"] == "freshuser@teyrano.example"
    assert me_data["name"] == "Fresh User"

    # 3. Login
    login_payload = {
        "email": "freshuser@teyrano.example",
        "password": "StrongPassword123!",
    }
    login_res = await async_client.post("/api/v1/auth/login", json=login_payload)
    assert login_res.status_code == 200
    assert "access_token" in login_res.json()


@pytest.mark.asyncio
async def test_login_invalid_credentials(async_client: AsyncClient):
    payload = {
        "email": "unknown@teyrano.example",
        "password": "WrongPassword!",
    }
    res = await async_client.post("/api/v1/auth/login", json=payload)
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_signup_and_login_normalize_email_case(async_client: AsyncClient):
    reg_payload = {
        "accepted_terms": True,
        "accepted_privacy_notice": True,
        "email": "  Fresh.User@Teyrano.Example  ",
        "name": "Fresh User",
        "password": "StrongPassword123!",
    }
    registered = await async_client.post("/api/v1/auth/register", json=reg_payload)
    assert registered.status_code == 201

    profile = await async_client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {registered.json()['access_token']}"},
    )
    assert profile.status_code == 200
    assert profile.json()["email"] == "fresh.user@teyrano.example"

    login = await async_client.post(
        "/api/v1/auth/login",
        json={"email": "FRESH.USER@TEYRANO.EXAMPLE", "password": "StrongPassword123!"},
    )
    assert login.status_code == 200
    assert login.json()["access_token"]


@pytest.mark.asyncio
async def test_signup_rejects_existing_email_with_different_case(async_client: AsyncClient):
    first = await async_client.post(
        "/api/v1/auth/register",
        json={
            "accepted_terms": True,
            "accepted_privacy_notice": True,
            "email": "same.user@teyrano.example",
            "name": "Same User",
            "password": "StrongPassword123!",
        },
    )
    assert first.status_code == 201

    duplicate = await async_client.post(
        "/api/v1/auth/register",
        json={
            "accepted_terms": True,
            "accepted_privacy_notice": True,
            "email": "SAME.USER@TEYRANO.EXAMPLE",
            "name": "Another User",
            "password": "StrongPassword123!",
        },
    )
    assert duplicate.status_code == 400
    assert duplicate.json()["detail"] == "A user with this email already exists"
