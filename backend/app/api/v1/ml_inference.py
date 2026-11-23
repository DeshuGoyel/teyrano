"""ML inference endpoints — fail-closed by design.

No `.pkl` artifact ships in this repository, and the honesty doctrine forbids
presenting an unbuilt model as live. These endpoints therefore answer with a
structured "model not available" response until a trained artifact is deployed
at the configured path. When an artifact IS present and loadable, predictions
are served and labelled as model estimates.
"""
import os
import pickle
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.rbac import get_current_user

router = APIRouter(prefix="/ml", tags=["ml-inference"])

ARTIFACT_DIR = os.environ.get("ML_ARTIFACT_DIR", "/var/lib/teyrano/ml/artifacts")
AVM_ARTIFACT = os.path.join(ARTIFACT_DIR, "avm.pkl")
ANOMALY_ARTIFACT = os.path.join(ARTIFACT_DIR, "anomaly.pkl")


class AvmPredictRequest(BaseModel):
    market: str = Field(..., min_length=2, max_length=2)
    property_type: str = Field(..., max_length=50)
    size_sqm: float = Field(..., gt=0)
    rooms: int = Field(..., ge=0)


class AvmPredictResponse(BaseModel):
    available: bool
    estimate_amount: Optional[float] = None
    currency: Optional[str] = None
    disclaimer: str = (
        "Estimate — verify before paying. Model output, not a registry or "
        "seller price."
    )
    detail: Optional[str] = None


class AnomalyDetectRequest(BaseModel):
    price_vs_registry_ratio: float = Field(..., gt=0)
    days_on_market: int = Field(..., ge=0)


class AnomalyDetectResponse(BaseModel):
    available: bool
    is_anomaly: Optional[bool] = None
    disclaimer: str = (
        "Heuristic/model flag only — a recorded price-vs-registry check, not a "
        "legal finding."
    )
    detail: Optional[str] = None


_model_cache: dict[str, Any] = {}


def _load_model(name: str, path: str) -> Any:
    """Lazily load a pickled model; raise 503 (fail-closed) when unavailable."""
    if name in _model_cache:
        return _model_cache[name]
    if not os.path.exists(path):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "code": "model_not_available",
                "message": (
                    f"No trained '{name}' model artifact is deployed. "
                    "Teyrano does not present model estimates without a model."
                ),
            },
        )
    try:
        with open(path, "rb") as fh:
            model = pickle.load(fh)
    except Exception as exc:  # corrupt artifact must also fail closed
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"code": "model_load_failed", "message": f"'{name}' artifact could not be loaded."},
        ) from exc
    _model_cache[name] = model
    return model


@router.post("/avm/predict", response_model=AvmPredictResponse)
async def avm_predict(payload: AvmPredictRequest, _user=Depends(get_current_user)) -> AvmPredictResponse:
    model = _load_model("avm", AVM_ARTIFACT)
    try:
        estimate = model.predict(
            [[payload.size_sqm, payload.rooms, payload.market, payload.property_type]]
        )
        amount = float(estimate[0])
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"code": "model_inference_failed", "message": "AVM inference failed."},
        ) from exc
    return AvmPredictResponse(available=True, estimate_amount=amount)


@router.post("/detect-anomaly", response_model=AnomalyDetectResponse)
async def detect_anomaly(
    payload: AnomalyDetectRequest, _user=Depends(get_current_user)
) -> AnomalyDetectResponse:
    model = _load_model("anomaly", ANOMALY_ARTIFACT)
    try:
        prediction = model.predict([[payload.price_vs_registry_ratio, payload.days_on_market]])
        is_anomaly = bool(prediction[0])
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"code": "model_inference_failed", "message": "Anomaly inference failed."},
        ) from exc
    return AnomalyDetectResponse(available=True, is_anomaly=is_anomaly)
