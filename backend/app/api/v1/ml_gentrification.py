from fastapi import APIRouter, Depends

from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.ml_gentrification import (
    GentrificationForecastRequest,
    GentrificationForecastResponse,
)
from app.services.ml_inference import MLInferenceService

router = APIRouter(
    prefix="/ml/gentrification",
    tags=["Machine Learning Neighborhood Gentrification & Rental Growth"],
)


@router.post("/forecast", response_model=GentrificationForecastResponse)
async def forecast_gentrification_endpoint(
    request: GentrificationForecastRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Neighborhood gentrification momentum and multi-year rental growth forecast
    calibrated on transit proximity, infrastructure catalysts, commercial absorption,
    and residential supply pipeline.
    """
    return MLInferenceService.forecast_gentrification(request)
