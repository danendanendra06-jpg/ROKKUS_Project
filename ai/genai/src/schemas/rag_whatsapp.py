"""Skema data untuk fitur RAG, Intent Classification, dan WhatsApp Integration."""

from datetime import datetime
from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class IntentType(str, Enum):
    """Kategori intent operasional asisten ROKKUS."""
    PRODUCT_INFO = "product_info"         # Pertanyaan produk, varian rasa, harga, rekomendasi menu
    ORDER_REQUEST = "order_request"       # Pemesanan produk oleh pelanggan
    CUSTOMER_COMPLAINT = "complaint"      # Keluhan / feedback kualitas produk atau layanan
    STOCK_SUMMARY = "stock_summary"       # Informasi stok atau ringkasan inventaris toko
    OUT_OF_CONTEXT = "out_of_context"     # Pertanyaan di luar konteks bisnis ROKKUS


class RAGDocument(BaseModel):
    """Representasi dokumen terindeks pada Vector Database lokal."""
    doc_id: str = Field(..., description="ID unik dokumen")
    title: str = Field(..., description="Judul dokumen atau nama produk")
    category: str = Field(..., description="Kategori produk atau domain pengetahuan")
    content: str = Field(..., description="Teks konten dokumen untuk embedding dan retrieval")
    price: Optional[float] = Field(None, description="Harga jual resmi jika berupa produk")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Metadata kontekstual tambahan")


class RAGSearchResult(BaseModel):
    """Hasil pencarian semantik similarity dari Vector Database."""
    document: RAGDocument
    score: float = Field(..., description="Skor kemiripan kosinus (0.0 - 1.0)")


class IntentClassificationResult(BaseModel):
    """Hasil klasifikasi intent percakapan menggunakan model AI terlatih."""
    intent: IntentType
    confidence: float = Field(..., ge=0.0, le=1.0, description="Tingkat keyakinan model")
    probabilities: Dict[str, float] = Field(default_factory=dict, description="Distribusi probabilitas antarkelas")
    model_version: str = Field("intent-classifier-tfidf-nb-v1", description="Versi model klasifikasi")


class ExtractedOrderItem(BaseModel):
    """Item produk yang berhasil diekstraksi dari percakapan pelanggan."""
    product_name: str
    matched_product_name: str
    product_id: Optional[str] = None
    quantity: int = Field(..., ge=1, description="Jumlah porsi yang dipesan")
    unit_price: float = Field(0.0, ge=0.0, description="Harga satuan resmi")
    subtotal: float = Field(0.0, ge=0.0, description="Subtotal harga (quantity * unit_price)")
    is_valid_product: bool = Field(True, description="Apakah produk cocok dengan master menu resmi")


class OrderExtractionResult(BaseModel):
    """Data pesanan terstruktur dari percakapan pelanggan."""
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    items: List[ExtractedOrderItem] = Field(default_factory=list)
    total_amount: float = Field(0.0, ge=0.0)
    order_notes: Optional[str] = None
    is_complete: bool = Field(False, description="Apakah pesanan memiliki minimal 1 item valid")
    requires_owner_confirmation: bool = Field(
        True,
        description="PENTING: Selalu true. Stok tidak pernah dikurangi otomatis sebelum konfirmasi pemilik."
    )


class WhatsAppIncomingMessage(BaseModel):
    """Payload pesan masuk dari WhatsApp Cloud API Webhook."""
    message_id: str
    from_number: str
    sender_name: Optional[str] = "Pelanggan ROKKUS"
    text: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class WhatsAppResponseMessage(BaseModel):
    """Respons asisten ROKKUS untuk dikirimkan kembali ke WhatsApp."""
    reply_text: str
    detected_intent: IntentType
    confidence: float
    order_draft: Optional[OrderExtractionResult] = None
    grounding_sources: List[str] = Field(default_factory=list)
    is_out_of_context: bool = False
    action_taken: str = Field(..., description="Deskripsi alur routing yang dieksekusi")
