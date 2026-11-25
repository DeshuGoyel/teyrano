import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_ml_gentrification_forecast_lifecycle(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        user = User(
            id="user-ml-gent-1",
            email="ml-gent@example.com",
            name="ML Gentrification Buyer",
            password_hash=get_password_hash("Password123!"),
        )
        session.add(user)
        await session.commit()

    token = create_access_token(user.id)
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Unauthenticated rejected
    unauth = await async_client.post(
        "/api/v1/ml/gentrification/forecast",
        json={"corridor": "bengaluru_whitefield"},
    )
    assert unauth.status_code == 401

    # 2. High-catalyst corridor forecast
    res = await async_client.post(
        "/api/v1/ml/gentrification/forecast",
        headers=headers,
        json={
            "corridor": "bengaluru_whitefield",
            "dist_to_metro_km": 0.4,
            "upcoming_infra_score": 8.8,
            "commercial_absorption_pct": 86.0,
            "supply_pipeline_units": 3000,
            "horizon_years": 5,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["corridor"] == "bengaluru_whitefield"
    assert data["horizon_years"] == 5
    assert 0.0 <= data["gentrification_momentum_score"] <= 100.0
    assert data["oversupply_risk_flag"] is False
    assert data["projected_annual_rent_growth_pct"] > 0
    assert data["projected_cumulative_rent_growth_pct"] > data["projected_annual_rent_growth_pct"]
    assert data["model_version"] == "calibrated_spatial_momentum_v1.0"
    assert "estimate" in data["statutory_disclaimer"].lower()
    assert len(data["key_catalysts"]) >= 1

    # 3. High supply pipeline triggers oversupply_risk_flag
    res_high_supply = await async_client.post(
        "/api/v1/ml/gentrification/forecast",
        headers=headers,
        json={
            "corridor": "dubai_marina",
            "dist_to_metro_km": 2.5,
            "upcoming_infra_score": 5.0,
            "commercial_absorption_pct": 62.0,
            "supply_pipeline_units": 18000,
            "horizon_years": 3,
        },
    )
    assert res_high_supply.status_code == 200
    high_supply_data = res_high_supply.json()
    assert high_supply_data["oversupply_risk_flag"] is True
    assert high_supply_data["horizon_years"] == 3
