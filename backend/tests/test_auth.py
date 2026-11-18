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
