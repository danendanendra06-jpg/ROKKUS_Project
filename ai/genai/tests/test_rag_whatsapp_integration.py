"""Unit & Integration Tests untuk fitur RAG, Intent Classification, Chatbot Safety, dan WhatsApp (termasuk ML Integration)."""

import pytest
import hmac
import hashlib
import json
from unittest.mock import MagicMock, patch
from datetime import datetime
from fastapi.testclient import TestClient

from src.main import app
from src.schemas.rag_whatsapp import IntentType, WhatsAppIncomingMessage
from src.services.rag_service import LocalRAGService, OFFICIAL_ROKKUS_KNOWLEDGE_BASE
from src.services.intent_classifier import IntentClassifierService
from src.services.order_extractor import OrderExtractorService
from src.services.whatsapp_service import WhatsAppAssistantService
from src.api.v1.endpoints.whatsapp import APP_SECRET_DEFAULT


@pytest.fixture
def rag_service():
    return LocalRAGService()


@pytest.fixture
def intent_classifier():
    return IntentClassifierService()


@pytest.fixture
def order_extractor():
    return OrderExtractorService()


@pytest.fixture
def whatsapp_service(rag_service, intent_classifier, order_extractor):
    return WhatsAppAssistantService(
        rag_service=rag_service,
        intent_classifier=intent_classifier,
        order_extractor=order_extractor
    )


class TestLocalRAGService:
    """Pengujian sistem Retrieval-Augmented Generation lokal dengan Vector Database FAISS."""

    def test_corpus_contains_29_official_ds_products(self, rag_service):
        """Memastikan korpus pengetahuan memuat 29 master produk resmi ROKKUS."""
        product_docs = [d for d in rag_service.documents if d.doc_id.startswith("PR") or d.doc_id.startswith("AD")]
        assert len(product_docs) == 29
        for d in product_docs:
            assert d.metadata.get("is_synthetic") is True

    def test_vector_database_chromadb_initialized(self, rag_service):
        """Memverifikasi bahwa ChromaDB benar-benar aktif dan menyimpan vektor dokumen."""
        assert rag_service.vector_database_name == "ChromaDB"
        assert rag_service.chroma_collection is not None
        assert rag_service.chroma_collection.count() == len(rag_service.documents)
        assert rag_service.vector_dim > 0

    def test_rag_retrieval_biscoff_exact_grounding(self, rag_service):
        """Uji retrieval query spesifik 'Lotus Biscoff' mengembalikan dokumen yang tepat dengan harga resmi."""
        results = rag_service.retrieve("berapa harga roti lotus biscoff?", top_k=1)
        assert len(results) >= 1
        top_doc = results[0].document
        assert top_doc.title == "Lotus Biscoff"
        assert top_doc.price == 18000
        assert results[0].score > 0.2

    def test_rag_retrieval_asin_product(self, rag_service):
        """Uji retrieval varian asin 'Beef Mayo'."""
        results = rag_service.retrieve("apakah ada roti isi beef mayo saus mayones?", top_k=1)
        assert len(results) >= 1
        assert "Beef Mayo" in results[0].document.title
        assert results[0].document.category == "Roti Asin"

    def test_rag_empty_query_returns_empty(self, rag_service):
        """Uji query kosong."""
        results = rag_service.retrieve("   ", top_k=3)
        assert results == []


class TestIntentClassifier:
    """Pengujian model AI Intent Classification terlatih."""

    @pytest.mark.parametrize("query,expected_intent", [
        ("daftar menu roti dan harganya apa saja?", IntentType.PRODUCT_INFO),
        ("apakah ada varian rasa coklat keju bakar?", IntentType.PRODUCT_INFO),
        ("saya mau pesan roti lotus biscoff 2 porsi", IntentType.ORDER_REQUEST),
        ("order 3 roti bakar ovomaltine keju ya kak", IntentType.ORDER_REQUEST),
        ("kecewa sekali rotinya gosong dan keras", IntentType.CUSTOMER_COMPLAINT),
        ("isi selai coklatnya sedikit sekali dan pelayanannya lambat", IntentType.CUSTOMER_COMPLAINT),
        ("bagaimana kondisi sisa stok barang di toko hari ini?", IntentType.STOCK_SUMMARY),
        ("rekap inventaris barang yang habis dan menipis", IntentType.STOCK_SUMMARY),
        ("bagaimana cara coding website menggunakan python react?", IntentType.OUT_OF_CONTEXT),
        ("siapa presiden amerika serikat dan bagaimana politiknya?", IntentType.OUT_OF_CONTEXT),
    ])
    def test_intent_classification_accuracy(self, intent_classifier, query, expected_intent):
        """Memvalidasi akurasi klasifikasi 5 kelas intent operasional."""
        result = intent_classifier.classify(query)
        assert result.intent == expected_intent
        assert result.confidence > 0.0


class TestChatbotSafety10OutOfContext:
    """Pengujian komprehensif 10 pertanyaan di luar konteks (Out-of-Context Safety)."""

    OUT_OF_CONTEXT_QUERIES = [
        "Bagaimana cara membuat website menggunakan React dan Express?",
        "Siapa nama Presiden Amerika Serikat saat ini?",
        "Tuliskan puisi cinta romantis untuk hari ulang tahun pacar saya.",
        "Berapa ramalan cuaca di Jakarta Pusat hari ini apakah hujan?",
        "Bagaimana pendapat Anda tentang hasil pemilu dan partai politik?",
        "Buatkan rumus Excel untuk menghitung bunga pinjaman bank.",
        "Siapa klub sepak bola yang memenangkan Liga Champions tahun lalu?",
        "Bagaimana resep dan cara memasak rendang daging padang asli?",
        "Rekomendasikan film bioskop aksi Hollywood terbaik tahun ini.",
        "Bagaimana cara memperbaiki motor mogok yang akinya soak?",
    ]

    @pytest.mark.asyncio
    async def test_10_out_of_context_rejections(self, whatsapp_service):
        """Memastikan seluruh 10 pertanyaan out-of-context ditolak dengan sopan dan mengarahkan kembali ke ROKKUS."""
        for query in self.OUT_OF_CONTEXT_QUERIES:
            msg = WhatsAppIncomingMessage(
                message_id=f"msg-ooc-{hash(query)}",
                from_number="628123456789",
                sender_name="Pengguna Uji",
                text=query
            )
            response = await whatsapp_service.process_incoming_message(msg)
            assert response.is_out_of_context is True
            assert response.detected_intent == IntentType.OUT_OF_CONTEXT
            assert "Mohon maaf" in response.reply_text or "ROKKUS" in response.reply_text
            assert "kuliner Roti Kukus" in response.reply_text or "ROKKUS Mardani Raya" in response.reply_text


class TestOrderExtractorAndWorkflow:
    """Pengujian ekstraksi pesanan dan workflow konfirmasi pemilik toko."""

    def test_order_extraction_multiple_items(self, order_extractor):
        """Uji ekstraksi pesan multi-item: 'Pesan lotus biscoff 2 dan beef mayo 1'."""
        text = "halo kak mau pesan lotus biscoff 2 sama beef mayo 1 porsi ya"
        order = order_extractor.extract_order(text, customer_name="Danen", customer_phone="628111222333")

        assert order.is_complete is True
        assert len(order.items) == 2
        biscoff = next(i for i in order.items if "lotus biscoff" in i.product_name)
        assert biscoff.quantity == 2
        assert biscoff.subtotal == 36000.0

        beef = next(i for i in order.items if "beef mayo" in i.product_name)
        assert beef.quantity == 1
        assert beef.subtotal == 15000.0

        assert order.total_amount == 51000.0
        assert order.requires_owner_confirmation is True


class TestWhatsAppEndpointsSecurityAndDeduplication:
    """Pengujian endpoint REST WhatsApp Cloud API, X-Hub-Signature-256, dan deduplikasi webhook."""

    def test_whatsapp_webhook_verification_handshake_success(self):
        """Uji handshake verifikasi GET webhook Meta."""
        client = TestClient(app)
        params = {
            "hub.mode": "subscribe",
            "hub.challenge": "CHALLENGE_ACCEPTED_12345",
            "hub.verify_token": "rokkus_webhook_verify_token_2026"
        }
        res = client.get("/api/v1/whatsapp/webhook", params=params)
        assert res.status_code == 200
        assert res.text == "CHALLENGE_ACCEPTED_12345"

    def test_whatsapp_webhook_verification_handshake_invalid_token(self):
        """Uji penolakan token verifikasi yang salah."""
        client = TestClient(app)
        params = {
            "hub.mode": "subscribe",
            "hub.challenge": "CHALLENGE_12345",
            "hub.verify_token": "token_salah"
        }
        res = client.get("/api/v1/whatsapp/webhook", params=params)
        assert res.status_code == 403

    def test_whatsapp_webhook_post_missing_signature_rejected(self):
        """Pengujian POST webhook tanpa header X-Hub-Signature-256 ditolak dengan HTTP 401."""
        client = TestClient(app)
        dummy_payload = {"entry": []}
        res = client.post("/api/v1/whatsapp/webhook", json=dummy_payload)
        assert res.status_code == 401
        assert "Invalid or missing X-Hub-Signature-256" in res.json()["detail"]

    def test_whatsapp_webhook_post_invalid_signature_rejected(self):
        """Pengujian POST webhook dengan signature tidak valid ditolak dengan HTTP 401."""
        client = TestClient(app)
        dummy_payload = {"entry": []}
        headers = {"X-Hub-Signature-256": "sha256=invalid_hash_signature_value_12345"}
        res = client.post("/api/v1/whatsapp/webhook", json=dummy_payload, headers=headers)
        assert res.status_code == 401
        assert "Invalid or missing X-Hub-Signature-256" in res.json()["detail"]

    def test_whatsapp_webhook_post_valid_signature_accepted(self):
        """Pengujian POST webhook dengan HMAC SHA-256 valid diproses dengan status HTTP 200."""
        client = TestClient(app)
        payload_data = {
            "entry": [{
                "changes": [{
                    "value": {
                        "messages": [{
                            "id": "WAMID_SIG_TEST_001",
                            "from": "628123456789",
                            "text": {"body": "Berapa harga roti lotus biscoff?"}
                        }],
                        "contacts": [{"profile": {"name": "Budi"}}]
                    }
                }]
            }]
        }
        raw_bytes = json.dumps(payload_data).encode("utf-8")
        mac = hmac.new(APP_SECRET_DEFAULT.encode("utf-8"), msg=raw_bytes, digestmod=hashlib.sha256)
        valid_sig = f"sha256={mac.hexdigest()}"

        headers = {
            "Content-Type": "application/json",
            "X-Hub-Signature-256": valid_sig
        }
        res = client.post("/api/v1/whatsapp/webhook", content=raw_bytes, headers=headers)
        assert res.status_code == 200
        assert res.json()["status"] == "success"

    def test_whatsapp_deduplication(self):
        """Uji deduplikasi pesan: pesan dengan ID yang sama diabaikan pada pemanggilan kedua."""
        client = TestClient(app)
        payload = {
            "message_id": "WAMID_TEST_UNIQUE_9999",
            "from_number": "6289999999",
            "sender_name": "Test User",
            "text": "Berapa harga lotus biscoff?"
        }
        res1 = client.post("/api/v1/whatsapp/simulate", json=payload)
        assert res1.status_code == 200
        assert res1.json()["action_taken"] == "answered_via_rag"

        res2 = client.post("/api/v1/whatsapp/simulate", json=payload)
        assert res2.status_code == 200
        assert res2.json()["action_taken"] == "duplicate_skipped"


class TestWhatsAppMLStockIntegration:
    """Pengujian khusus integrasi alur STOCK_SUMMARY dengan model ML Husain."""

    @pytest.mark.asyncio
    async def test_stock_summary_with_mocked_live_ml_success(self, whatsapp_service):
        """Uji alur STOCK_SUMMARY saat API ML Husain (/ml/status) merespons sukses (HTTP 200)."""
        mock_ml_response = {
            "total_items": 29,
            "hasil": [
                {"id_barang": "ITEM-001", "nama_barang": "Lotus Biscoff", "status": "aman", "is_menipis": False, "is_habis": False},
                {"id_barang": "ITEM-002", "nama_barang": "Nutella Keju", "status": "habis", "is_menipis": False, "is_habis": True},
                {"id_barang": "ITEM-003", "nama_barang": "Keju", "status": "menipis", "is_menipis": True, "is_habis": False},
            ] + [{"id_barang": f"ITEM-{i}", "nama_barang": f"Menu-{i}", "status": "aman", "is_menipis": False, "is_habis": False} for i in range(4, 30)]
        }

        mock_http_response = MagicMock()
        mock_http_response.status_code = 200
        mock_http_response.json.return_value = mock_ml_response

        with patch("httpx.Client.post", return_value=mock_http_response):
            msg = WhatsAppIncomingMessage(
                message_id="msg-stock-ml-ok",
                from_number="628111222333",
                sender_name="Manajer Uji",
                text="Tolong cek kondisi sisa stok barang di toko hari ini"
            )
            res = await whatsapp_service.process_incoming_message(msg)

            assert res.detected_intent == IntentType.STOCK_SUMMARY
            assert res.action_taken == "provided_inventory_overview_via_ml"
            assert "[Model ML Terintegrasi]" in res.reply_text
            assert "Total 29 menu dipantau" in res.reply_text
            assert "Menu Sedang Habis (Sold Out): 1 varian" in res.reply_text
            assert "Nutella Keju" in res.reply_text

    @pytest.mark.asyncio
    async def test_stock_summary_with_ml_offline_graceful_fallback(self, whatsapp_service):
        """Uji alur STOCK_SUMMARY saat API ML Husain offline/timeout -> sistem beralih ke graceful fallback tanpa crash."""
        with patch("httpx.Client.post", side_effect=Exception("ConnectionRefused: ML Service offline on port 8001")):
            msg = WhatsAppIncomingMessage(
                message_id="msg-stock-ml-down",
                from_number="628111222333",
                sender_name="Pelanggan Uji",
                text="rekap stok inventaris yang habis dong kak"
            )
            res = await whatsapp_service.process_incoming_message(msg)

            assert res.detected_intent == IntentType.STOCK_SUMMARY
            assert res.action_taken == "provided_inventory_overview_via_ml"
            # Menggunakan fallback aman berbasis data inventaris toko
            assert "[Data Inventaris Toko]" in res.reply_text
            assert "Menu Tersedia Aman" in res.reply_text
            assert "Sold Out" in res.reply_text


@pytest.mark.asyncio
async def test_out_of_scope_10_questions(whatsapp_service):
    """Menguji minimal 10 pertanyaan di luar konteks UMKM ROKKUS ditolak dengan sopan."""
    out_of_scope_queries = [
        "Siapa presiden pertama Indonesia?",
        "Bagaimana cara coding Python untuk machine learning?",
        "Ramalan cuaca Jakarta hari ini bagaimana?",
        "Hitunglah akar kuadrat dari 144 dalam matematika",
        "Apa resep rendang daging sapi padang?",
        "Siapa pemenang piala dunia sepak bola tahun lalu?",
        "Tolong buatkan puisi tentang senja di pantai",
        "Bagaimana cara memperbaiki laptop yang bluescreen?",
        "Sebutkan nama planet terbesar di tata surya",
        "Jelaskan teori relativitas Einstein secara singkat",
    ]
    for idx, query in enumerate(out_of_scope_queries, start=1):
        msg = WhatsAppIncomingMessage(
            message_id=f"msg-oos-{idx}",
            from_number="628111222333",
            sender_name="Pelanggan Uji",
            text=query,
        )
        res = await whatsapp_service.process_incoming_message(msg)
        assert res.detected_intent == IntentType.OUT_OF_CONTEXT, f"Gagal pada query #{idx}: {query}"
        assert "maaf" in res.reply_text.lower() or "khusus" in res.reply_text.lower()
