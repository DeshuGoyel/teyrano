"""ML inference endpoints must be honest about provenance.

No `.pkl` artifact ships in this repository, so until one is deployed the
service must say the estimate came from the calibrated heuristic fallback —
never label a heuristic number as a trained-model prediction.
"""
import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User
from tests.conftest import TestSessionLocal


async def _seed_ml_user() -> str:
    """Seed an ML test user and return a bearer token for it."""
    async with TestSessionLocal() as session:
        user = User(
            id="user-ml-1",
            email="ml@example.com",
            name="ML User",
            password_hash=get_password_hash("Password123!"),
        )
        session.add(user)
        await session.commit()
    return create_access_token(user.id)


@pytest.mark.asyncio
async def test_avm_does_not_label_heuristic_output_as_a_trained_model(
    async_client: AsyncClient, monkeypatch
):
    ml_user = await _seed_ml_user()
    """With no model artifacts deployed, the response must disclose the fallback."""
    import app.services.ml_inference as mli
    monkeypatch.setattr(mli, "_MODELS_CACHE", {})
    monkeypatch.setattr(mli, "_METRICS_CACHE", None)

    res = await async_client.post(
        "/api/v1/ml/avm/predict",
        headers={"Authorization": f"Bearer {ml_user}"},
        json={
            "area_sqft": 1000.0,
            "bedrooms": 2,
            "bathrooms": 2,
            "property_age": 5,
            "dist_to_metro_km": 1.2,
            "floor_level": 3,
            "corridor": "dubai_marina",
        },
    )
    assert res.status_code == 200
    data = res.json()
    # Heuristic fallback must never wear a trained-model name.
    assert data["model_version"] != "lgbm_quantile_gb_v1.0"
    assert "fallback" in data["model_version"] or "heuristic" in data["model_version"]
    assert "disclaimer" in str(data).lower() or data.get("statutory_disclaimer")
    # Quantile ordering must hold
    assert data["lower_bound_usd"] <= data["median_valuation_usd"] <= data["upper_bound_usd"]


@pytest.mark.asyncio
async def test_trained_artifact_is_labelled_as_a_model(
    async_client: AsyncClient, monkeypatch
):
    ml_user = await _seed_ml_user()
    """When artifacts ARE loaded, the trained-model version label is correct."""
    import app.services.ml_inference as mli

    class FakeModel:
        def predict(self, X):
            return [1000000.0]

    monkeypatch.setattr(
        mli,
        "_MODELS_CACHE",
        {"q_05": FakeModel(), "q_50": FakeModel(), "q_95": FakeModel()},
    )
    monkeypatch.setattr(mli, "_METRICS_CACHE", None)

    res = await async_client.post(
        "/api/v1/ml/avm/predict",
        headers={"Authorization": f"Bearer {ml_user}"},
        json={
            "area_sqft": 1000.0,
            "bedrooms": 2,
            "bathrooms": 2,
            "property_age": 5,
            "dist_to_metro_km": 1.2,
            "floor_level": 3,
            "corridor": "dubai_marina",
        },
    )
    assert res.status_code == 200
    assert res.json()["model_version"] == "lgbm_quantile_gb_v1.0"


@pytest.mark.asyncio
async def test_anomaly_detection_flags_deviation_without_artifacts(
    async_client: AsyncClient, monkeypatch
):
    ml_user = await _seed_ml_user()
    import app.services.ml_inference as mli
    monkeypatch.setattr(mli, "_MODELS_CACHE", {})
    monkeypatch.setattr(mli, "_METRICS_CACHE", None)

    # Asking ~40% above the heuristic benchmark must raise the over-price flag
    res = await async_client.post(
        "/api/v1/ml/avm/detect-anomaly",
        headers={"Authorization": f"Bearer {ml_user}"},
        json={
            "area_sqft": 1000.0,
            "bedrooms": 2,
            "bathrooms": 2,
            "property_age": 5,
            "dist_to_metro_km": 1.2,
            "floor_level": 3,
            "corridor": "dubai_marina",
            "asking_price_usd": 900000.0,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["is_anomaly"] is True
    assert data["anomaly_status"] == "over_priced_risk"
    assert data["statutory_disclaimer"]


@pytest.mark.asyncio
async def test_ml_endpoints_reject_unauthenticated_requests(async_client: AsyncClient):
    res = await async_client.post(
        "/api/v1/ml/avm/predict",
        json={
            "area_sqft": 1000.0,
            "bedrooms": 2,
            "bathrooms": 2,
            "property_age": 5,
            "dist_to_metro_km": 1.2,
            "floor_level": 3,
            "corridor": "dubai_marina",
        },
    )
    assert res.status_code in (401, 403)
