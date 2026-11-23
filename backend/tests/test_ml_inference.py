"""ML inference endpoints must fail closed when no artifact is deployed."""
import pytest
from httpx import AsyncClient

from app.core.security import create_access_token, get_password_hash
from app.models.models import User
from tests.conftest import TestSessionLocal


@pytest.mark.asyncio
async def test_ml_endpoints_fail_closed_without_artifacts(async_client: AsyncClient, monkeypatch):
    async with TestSessionLocal() as session:
        user = User(
            id="user-ml-1",
            email="ml@example.com",
            name="ML User",
            password_hash=get_password_hash("Password123!"),
        )
        session.add(user)
        await session.commit()

    token = create_access_token(user.id)
    headers = {"Authorization": f"Bearer {token}"}

    import app.api.v1.ml_inference as ml
    monkeypatch.setattr(ml, "AVM_ARTIFACT", "/nonexistent/avm.pkl")
    monkeypatch.setattr(ml, "ANOMALY_ARTIFACT", "/nonexistent/anomaly.pkl")
    ml._model_cache.clear()

    # AVM: no artifact -> 503 model_not_available, never a fabricated price
    res = await async_client.post(
        "/api/v1/ml/avm/predict",
        headers=headers,
        json={"market": "AE", "property_type": "apartment", "size_sqm": 95.0, "rooms": 2},
    )
    assert res.status_code == 503
    assert res.json()["detail"]["code"] == "model_not_available"

    # Anomaly: same contract
    res = await async_client.post(
        "/api/v1/ml/detect-anomaly",
        headers=headers,
        json={"price_vs_registry_ratio": 1.4, "days_on_market": 30},
    )
    assert res.status_code == 503
    assert res.json()["detail"]["code"] == "model_not_available"

    # Unauthenticated requests are rejected before anything else
    res = await async_client.post(
        "/api/v1/ml/avm/predict",
        json={"market": "AE", "property_type": "apartment", "size_sqm": 95.0, "rooms": 2},
    )
    assert res.status_code in (401, 403)
