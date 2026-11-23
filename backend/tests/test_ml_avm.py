import pytest
from httpx import AsyncClient
from app.core.security import create_access_token, get_password_hash
from app.models.models import User
from tests.conftest import TestSessionLocal

@pytest.mark.asyncio
async def test_ml_avm_predict_quantile_monotonicity(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        user = User(
            id="user-ml-avm-001",
            email="ml_avm_tester_1@teyrano.example",
            name="ML AVM Tester",
            password_hash=get_password_hash("Password123!"),
        )
        session.add(user)
        await session.commit()

    token = create_access_token(user.id)
    headers = {"Authorization": f"Bearer {token}"}

    payload = {
        "area_sqft": 1450.0,
        "bedrooms": 2,
        "bathrooms": 2,
        "property_age": 3.5,
        "dist_to_metro_km": 0.5,
        "floor_level": 18,
        "corridor": "dubai_downtown",
        "asking_price_usd": 1200000.0,
    }

    res = await async_client.post("/api/v1/ml/avm/predict", json=payload, headers=headers)
    assert res.status_code == 200, res.text
    data = res.json()

    assert "median_valuation_usd" in data
    assert "lower_bound_usd" in data
    assert "upper_bound_usd" in data
    assert data["confidence_interval_pct"] == 90.0

    # Monotonic quantile constraint: Q05 <= Q50 <= Q95
    assert data["lower_bound_usd"] <= data["median_valuation_usd"]
    assert data["median_valuation_usd"] <= data["upper_bound_usd"]
    assert data["price_per_sqft_usd"] > 0
    assert "statutory_disclaimer" in data
    assert "technology platform" in data["statutory_disclaimer"].lower()

@pytest.mark.asyncio
async def test_ml_avm_anomaly_detection_under_invoiced(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        user = User(
            id="user-ml-avm-002",
            email="ml_avm_tester_2@teyrano.example",
            name="ML Anomaly Tester",
            password_hash=get_password_hash("Password123!"),
        )
        session.add(user)
        await session.commit()

    token = create_access_token(user.id)
    headers = {"Authorization": f"Bearer {token}"}

    # Grossly under-invoiced price ($200,000 for a luxury Downtown Dubai 2BR worth ~$1.1M)
    payload = {
        "area_sqft": 1400.0,
        "bedrooms": 2,
        "bathrooms": 2,
        "property_age": 1.0,
        "dist_to_metro_km": 0.3,
        "floor_level": 25,
        "corridor": "dubai_downtown",
        "asking_price_usd": 200000.0,
    }

    res = await async_client.post("/api/v1/ml/avm/detect-anomaly", json=payload, headers=headers)
    assert res.status_code == 200, res.text
    data = res.json()

    assert data["is_anomaly"] is True
    assert data["anomaly_status"] == "under_invoiced_risk"
    assert data["registry_price_deviation_pct"] < -25.0
    assert data["median_benchmark_usd"] > 500000.0

@pytest.mark.asyncio
async def test_ml_avm_anomaly_detection_normal(async_client: AsyncClient):
    async with TestSessionLocal() as session:
        user = User(
            id="user-ml-avm-003",
            email="ml_avm_tester_3@teyrano.example",
            name="ML Normal Tester",
            password_hash=get_password_hash("Password123!"),
        )
        session.add(user)
        await session.commit()

    token = create_access_token(user.id)
    headers = {"Authorization": f"Bearer {token}"}

    # Normal market-aligned asking price
    payload = {
        "area_sqft": 1200.0,
        "bedrooms": 2,
        "bathrooms": 2,
        "property_age": 4.0,
        "dist_to_metro_km": 0.7,
        "floor_level": 12,
        "corridor": "dubai_marina",
        "asking_price_usd": 720000.0,
    }

    res = await async_client.post("/api/v1/ml/avm/detect-anomaly", json=payload, headers=headers)
    assert res.status_code == 200, res.text
    data = res.json()

    assert data["anomaly_status"] == "normal"
    assert "statutory_disclaimer" in data
