"""Endpoint untuk layanan Daily Stock Summary."""

import logging
import os
from fastapi import APIRouter, Depends, HTTPException, status

from ....adapters.ml_integration_adapter import MLGenAIIntegrator, MLServiceClient
from ....core.config import settings
from ....schemas.summary import (
    DailyStockSummaryRequest,
    DailyStockSummaryResponse,
)
from ....services.summary_service import DailySummaryService
from ....services.summary_llm import MockSummaryLLMService
from ....services.gemini_summary_llm import GeminiSummaryLLMService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/summary", tags=["Summary"])


def get_summary_service() -> DailySummaryService:
    """Dependency provider untuk DailySummaryService dengan Factory Pattern.

    Memilih antara GeminiSummaryLLMService atau MockSummaryLLMService
    berdasarkan konfigurasi environment (LLM_PROVIDER).
    """
    if str(settings.LLM_PROVIDER).lower() == "gemini" and settings.GEMINI_API_KEY:
        try:
            gemini_llm = GeminiSummaryLLMService(
                api_key=settings.GEMINI_API_KEY,
                model_name=settings.GEMINI_MODEL_NAME,
                timeout_seconds=getattr(settings, "GEMINI_TIMEOUT_SECONDS", 10.0),
            )
            return DailySummaryService(llm_service=gemini_llm)
        except Exception as e:
            logger.warning(
                f"Gagal menginisialisasi GeminiSummaryLLMService: {e}. Menggunakan MockSummaryLLMService."
            )

    return DailySummaryService(llm_service=MockSummaryLLMService())


def get_ml_integrator() -> MLGenAIIntegrator:
    """Dependency provider untuk orkestrator Hybrid AI (ML + GenAI)."""
    ml_url = os.environ.get("ML_SERVICE_URL", "http://127.0.0.1:8001")
    mock_mode = os.environ.get("ML_MOCK_MODE", "false").strip().lower() in ("1", "true", "yes")
    return MLGenAIIntegrator(ml_client=MLServiceClient(base_url=ml_url, timeout=5.0, mock_mode=mock_mode))


@router.post(
    "/daily",
    response_model=DailyStockSummaryResponse,
    status_code=status.HTTP_200_OK,
    summary="Menghasilkan ringkasan stok harian UMKM",
    description=(
        "Menerima data stok sintetis harian melalui request JSON, mengklasifikasikan "
        "status barang (EMPTY, LOW, SAFE) sesuai aturan konsisten, dan "
        "menghasilkan narasi ringkasan stok dalam bahasa Indonesia berbasis AI/Mock Service."
    ),
)
async def generate_daily_stock_summary(
    request: DailyStockSummaryRequest,
    service: DailySummaryService = Depends(get_summary_service),
    ml_integrator: MLGenAIIntegrator = Depends(get_ml_integrator),
) -> DailyStockSummaryResponse:
    """Endpoint untuk menghasilkan ringkasan stok harian."""
    try:
        ds_rows = [
            {
                "product_id": item.id or f"ITEM_{idx + 1}",
                "product_name": item.name,
                "category": item.category,
                "stok_akhir": item.current_stock,
                "batas_minimum": item.minimum_stock,
            }
            for idx, item in enumerate(request.items)
        ]
        predict_in, forecast_in, _ = ml_integrator.build_ml_inputs_from_ds(ds_rows, {})
        ml_result = ml_integrator.run_hybrid_ml_analysis(predict_in, forecast_in, horizon_days=7)
        return service.generate_summary(
            request,
            ml_predictions=ml_result.get("ml_predictions") or None,
            ml_forecasts=ml_result.get("ml_forecasts") or None,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Validasi data gagal: {str(e)}",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Terjadi kesalahan internal saat memproses ringkasan: {str(e)}",
        )

