"""Endpoint untuk layanan Daily Stock Summary."""

import asyncio
import logging
import os
from fastapi import APIRouter, Depends, HTTPException, status

from ....adapters.ds_dataset_adapter import DSDatasetAdapter
from ....adapters.ml_integration_adapter import MLGenAIIntegrator, MLServiceClient
from ....core.config import settings
from ....schemas.summary import (
    ActualStockAnalysisResponse,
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
        ds_rows = []
        features_7d = {}
        for idx, item in enumerate(request.items):
            pid = item.id or f"ITEM_{idx + 1}"
            ds_rows.append({
                "product_id": pid,
                "product_name": item.name,
                "category": item.category,
                "stok_akhir": item.current_stock,
                "batas_minimum": item.minimum_stock,
                "total_masuk": item.total_masuk if item.total_masuk is not None else 0.0,
                "total_keluar": item.total_keluar if item.total_keluar is not None else 0.0,
            })
            if (
                item.avg_keluar_7h is not None
                and item.total_masuk_7h is not None
                and item.total_keluar_7h is not None
            ):
                features_7d[pid] = {
                    "avg_keluar_7h": item.avg_keluar_7h,
                    "total_masuk_7h": item.total_masuk_7h,
                    "total_keluar_7h": item.total_keluar_7h,
                }
        predict_in, forecast_in, _ = ml_integrator.build_ml_inputs_from_ds(ds_rows, features_7d)
        ml_result = await asyncio.to_thread(ml_integrator.run_hybrid_ml_analysis, predict_in, forecast_in, 7)
        return await service.agenerate_summary(
            request,
            ml_predictions=ml_result.get("ml_predictions") or None,
            ml_forecasts=ml_result.get("ml_forecasts") or None,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Validasi data gagal: {str(e)}",
        )
    except Exception:
        logger.exception("Terjadi kesalahan internal saat memproses /summary/daily")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Terjadi kesalahan internal saat memproses ringkasan.",
        )


@router.post(
    "/actual",
    response_model=ActualStockAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Menghasilkan ringkasan analisis stok bahan baku aktual (snapshot DS)",
    description=(
        "Membaca snapshot data/final/hasil_analisis_stok.json secara read-only. "
        "Mempertahankan nilai null tanpa klasifikasi EMPTY/LOW/SAFE atau prediksi ML "
        "apabila data historis tidak cukup."
    ),
)
async def generate_actual_stock_summary(
    service: DailySummaryService = Depends(get_summary_service),
) -> ActualStockAnalysisResponse:
    """Endpoint untuk menghasilkan ringkasan faktual dari snapshot analisis stok aktual DS."""
    try:
        adapter = DSDatasetAdapter()
        actual_req, actual_meta = adapter.load_actual_analysis_json()
        return await service.generate_actual_analysis_summary(
            actual_req,
            source=actual_meta.get("source", "ds_final_actual_dec2026"),
        )
    except FileNotFoundError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"File snapshot analisis aktual tidak ditemukan: {str(e)}",
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Data snapshot analisis aktual tidak valid: {str(e)}",
        )
    except Exception:
        logger.exception("Terjadi kesalahan internal saat memproses /summary/actual")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Terjadi kesalahan internal saat memproses analisis aktual.",
        )

