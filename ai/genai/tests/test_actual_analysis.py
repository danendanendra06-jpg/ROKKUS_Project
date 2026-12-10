"""Pengujian menyeluruh integrasi data aktual (data/final/hasil_analisis_stok.json)."""

import json
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from src.adapters.ds_dataset_adapter import DS_ACTUAL_DATA_SOURCE, DSDatasetAdapter
from src.api.v1.endpoints.summary import get_summary_service
from src.main import app
from src.services.summary_llm import BaseSummaryLLMService, MockSummaryLLMService
from src.services.summary_service import DailySummaryService


def test_adapter_loads_actual_json_preserving_nulls_and_metadata():
    adapter = DSDatasetAdapter()
    req, meta = adapter.load_actual_analysis_json()

    assert req.basis_data == "aktual"
    assert req.periode_analisis == "2026-12"
    assert req.tanggal_catatan_aktual == "2026-12-07"
    assert req.status_prediksi == "TIDAK_DILAKUKAN_DATA_HISTORIS_TIDAK_CUKUP"
    assert len(req.items) == 5
    # Nilai null tidak boleh diubah menjadi 0
    assert req.items[0].stok_akhir_pcs is None
    assert req.items[0].stok_minimum_pcs is None
    # Metadata aktual terpisah dari data sintetis
    assert meta["is_synthetic"] is False
    assert meta["source"] == DS_ACTUAL_DATA_SOURCE
    assert "disclaimer" not in meta


def test_adapter_actual_json_errors(tmp_path):
    adapter = DSDatasetAdapter()

    with pytest.raises(FileNotFoundError):
        adapter.load_actual_analysis_json(tmp_path / "tidak_ada.json")

    bad_json = tmp_path / "bad.json"
    bad_json.write_text("{not-valid-json", encoding="utf-8")
    with pytest.raises(ValueError, match="Format JSON tidak valid"):
        adapter.load_actual_analysis_json(bad_json)

    bad_schema = tmp_path / "bad_schema.json"
    bad_schema.write_text(json.dumps({"metadata": {}}), encoding="utf-8")
    with pytest.raises(ValueError, match="Struktur JSON"):
        adapter.load_actual_analysis_json(bad_schema)


def test_actual_endpoint_success_and_butter_note():
    app.dependency_overrides[get_summary_service] = lambda: DailySummaryService(llm_service=MockSummaryLLMService())
    try:
        client = TestClient(app)
        res = client.post("/api/v1/summary/actual")
        assert res.status_code == 200
        body = res.json()
        assert body["status"] == "success"
        assert body["is_synthetic"] is False
        assert body["source"] == "ds_final_actual_dec2026"
        assert "TIDAK_DILAKUKAN_DATA_HISTORIS_TIDAK_CUKUP" in body["ml_skipped_reason"]
        assert "2026-12-07" in body["summary"]
        assert "Butter/Margarine (RM004): keluar 2 pcs" in body["summary"]
        assert len(body["items"]) == 5
    finally:
        app.dependency_overrides.clear()


def test_actual_endpoint_error_404_and_422():
    client = TestClient(app)
    with patch.object(DSDatasetAdapter, "load_actual_analysis_json", side_effect=FileNotFoundError("missing")):
        res_404 = client.post("/api/v1/summary/actual")
        assert res_404.status_code == 404

    with patch.object(DSDatasetAdapter, "load_actual_analysis_json", side_effect=ValueError("invalid json")):
        res_422 = client.post("/api/v1/summary/actual")
        assert res_422.status_code == 422


def test_actual_endpoint_gemini_valid_and_timeout_fallback():
    class ValidGeminiMock(BaseSummaryLLMService):
        @property
        def provider_name(self) -> str:
            return "gemini-3.8-flash"

        async def generate_summary_json(self, system_prompt, user_prompt, valid_item_refs, context):
            return json.dumps({
                "summary": "Snapshot aktual 2026-12-07 mencatat 5 bahan baku; Butter/Margarine keluar 2 pcs, stok akhir belum tersedia."
            })

    class TimeoutGeminiMock(BaseSummaryLLMService):
        @property
        def provider_name(self) -> str:
            return "gemini-3.8-flash"

        async def generate_summary_json(self, system_prompt, user_prompt, valid_item_refs, context):
            raise TimeoutError("504 DEADLINE_EXCEEDED")

    client = TestClient(app)
    app.dependency_overrides[get_summary_service] = lambda: DailySummaryService(llm_service=ValidGeminiMock())
    try:
        res_ok = client.post("/api/v1/summary/actual")
        assert res_ok.status_code == 200
        body_ok = res_ok.json()
        assert body_ok["provider"] == "gemini-3.8-flash"
        assert "Butter/Margarine keluar 2 pcs" in body_ok["summary"]
    finally:
        app.dependency_overrides.clear()

    app.dependency_overrides[get_summary_service] = lambda: DailySummaryService(llm_service=TimeoutGeminiMock())
    try:
        res_fb = client.post("/api/v1/summary/actual")
        assert res_fb.status_code == 200
        body_fb = res_fb.json()
        assert body_fb["provider"] == "deterministic_fallback"
        assert "Stok fisik akhir belum tersedia (null)" in body_fb["summary"]
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_actual_guardrails_reject_hallucinations_and_allow_valid_facts():
    adapter = DSDatasetAdapter()
    req, _ = adapter.load_actual_analysis_json()

    class HallucinatingLLM(BaseSummaryLLMService):
        def __init__(self, text_out: str):
            self._text_out = text_out

        @property
        def provider_name(self) -> str:
            return "gemini-3.8-flash"

        async def generate_summary_json(self, system_prompt, user_prompt, valid_item_refs, context):
            return json.dumps({"summary": self._text_out})

    # 1. Klaim stok akhir fiktif ditolak -> fallback
    res_fiktif = await DailySummaryService(
        llm_service=HallucinatingLLM("Stok akhir Roti sebesar 15 pcs.")
    ).generate_actual_analysis_summary(req)
    assert res_fiktif.provider == "deterministic_fallback"

    # 2. Prediksi spekulatif ditolak -> fallback
    res_spec = await DailySummaryService(
        llm_service=HallucinatingLLM("Stok diperkirakan habis dalam 3 hari ke depan.")
    ).generate_actual_analysis_summary(req)
    assert res_spec.provider == "deterministic_fallback"

    # 3. Pernyataan negatif + fakta Butter/Margarine 2 pcs diterima
    res_ok = await DailySummaryService(
        llm_service=HallucinatingLLM(
            "Snapshot 2026-12-07: Butter/Margarine keluar 2 pcs; klasifikasi EMPTY/LOW/SAFE tidak dilakukan."
        )
    ).generate_actual_analysis_summary(req)
    assert res_ok.provider == "gemini-3.8-flash"


def test_http_500_does_not_leak_internal_details():
    client = TestClient(app)
    with patch.object(DSDatasetAdapter, "load_actual_analysis_json", side_effect=RuntimeError("SECRET_INTERNAL_PATH_XYZ")):
        res = client.post("/api/v1/summary/actual")
        assert res.status_code == 500
        assert "SECRET_INTERNAL_PATH_XYZ" not in res.text


@pytest.mark.asyncio
async def test_concurrent_daily_summary_requests():
    import asyncio
    import httpx
    from src.api.v1.endpoints.summary import get_ml_integrator
    from src.adapters.ml_integration_adapter import MLGenAIIntegrator, MLServiceClient

    app.dependency_overrides[get_summary_service] = lambda: DailySummaryService(llm_service=MockSummaryLLMService())
    app.dependency_overrides[get_ml_integrator] = lambda: MLGenAIIntegrator(ml_client=MLServiceClient(mock_mode=True))
    try:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
            payload = {
                "date": "2026-09-30",
                "items": [{"id": "PR001", "name": "Lotus Biscoff", "current_stock": 12.0, "minimum_stock": 5.0, "unit": "porsi"}],
            }
            responses = await asyncio.gather(*[ac.post("/api/v1/summary/daily", json=payload) for _ in range(5)])
            assert all(r.status_code == 200 for r in responses)
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_mixed_clause_hallucination_rejected_and_disclaimer_consistency():
    from datetime import date
    from src.schemas.summary import DailyStockItemInput, DailyStockSummaryRequest

    # 1. Kasus campuran: klausa 1 valid (negasi), klausa 2 fiktif (klaim stok akhir & EMPTY) -> wajib ditolak
    mixed_text = "Klasifikasi EMPTY/LOW/SAFE tidak dilakukan. Namun stok akhir Roti 15 pcs dan Selai berstatus EMPTY."
    assert DailySummaryService._validate_actual_summary_text(mixed_text) is False

    # 2. Disclaimer agenerate_summary() konsisten untuk is_synthetic=True vs False
    svc = DailySummaryService(llm_service=MockSummaryLLMService())
    req = DailyStockSummaryRequest(
        date=date(2026, 9, 30),
        items=[DailyStockItemInput(id="PR001", name="Lotus Biscoff", current_stock=12.0, minimum_stock=5.0, unit="porsi")],
    )
    res_syn = await svc.agenerate_summary(req, is_synthetic=True)
    res_act = await svc.agenerate_summary(req, is_synthetic=False)
    assert "sintetis/ilustratif" in res_syn.data.meta.disclaimer
    assert "sintetis/ilustratif" not in res_act.data.meta.disclaimer
    assert "data operasional yang diberikan" in res_act.data.meta.disclaimer
