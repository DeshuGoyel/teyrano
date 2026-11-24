from fastapi import APIRouter, Depends
from app.schemas.ml_yield import (
    YieldPredictionRequest,
    YieldPredictionResponse,
)
from app.services.ml_inference import MLInferenceService
from app.core.rbac import get_current_user
from app.models.models import User

router = APIRouter(prefix="/ml/yield", tags=["Machine Learning Yield & Appreciation"])


@router.post("/predict", response_model=YieldPredictionResponse)
async def predict_yield_endpoint(
    request: YieldPredictionRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Sub-second cross-border gross rental yield and 3-year capital appreciation prediction.
    Outputs gross yield percentiles (q10, q50, q90), 3yr CAGR, and estimated net cap rate
    calibrated against Dubai DLD Ejari and India RERA registry baselines.
    """
    return MLInferenceService.predict_yield(request)
