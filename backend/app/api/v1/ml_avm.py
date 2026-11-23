from fastapi import APIRouter, Depends
from app.schemas.ml_avm import (
    AVMValuationRequest,
    AVMValuationResponse,
    AVMAnomalyDetectionRequest,
    AVMAnomalyDetectionResponse,
)
from app.services.ml_inference import MLInferenceService
from app.core.rbac import get_current_user
from app.models.models import User

router = APIRouter(prefix="/ml/avm", tags=["Machine Learning AVM"])

@router.post("/predict", response_model=AVMValuationResponse)
async def predict_valuation(
    request: AVMValuationRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Sub-second real-time property valuation using Quantile Gradient Boosting.
    Outputs the median valuation ($q_{50}$) along with a 90% confidence interval ($q_{05}$ to $q_{95}$).
    Optionally evaluates asking price against registry anomaly bounds.
    """
    return MLInferenceService.predict_avm(request)


@router.post("/detect-anomaly", response_model=AVMAnomalyDetectionResponse)
async def detect_anomaly(
    request: AVMAnomalyDetectionRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Scores an asking price against the Isolation Forest trained on official registry transactions
    to detect under-invoicing or speculative over-pricing risks.
    """
    return MLInferenceService.detect_anomaly(request)
