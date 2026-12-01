"""Model AI Intent Classification Terlatih untuk ROKKUS Assistant.

Menggunakan:
- Arsitektur: TF-IDF Vectorizer + Multinomial Naive Bayes Classifier yang dilatih pada dataset ujaran percakapan UMKM ROKKUS.
- 5 Kelas Intent Operasional:
  1. product_info: Pertanyaan produk, varian rasa, harga, rekomendasi menu
  2. order_request: Pemesanan produk pelanggan
  3. complaint: Keluhan / feedback kualitas produk atau layanan
  4. stock_summary: Informasi stok atau ringkasan inventaris toko
  5. out_of_context: Pertanyaan di luar konteks bisnis ROKKUS
"""

from typing import List, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline

from ..schemas.rag_whatsapp import IntentType, IntentClassificationResult


# Dataset pelatihan percakapan UMKM ROKKUS (corpus ujaran berimbang untuk 5 kelas)
ROKKUS_INTENT_TRAINING_CORPUS: List[Tuple[str, str]] = [
    # 1. PRODUCT_INFO
    ("menu roti apa saja yang tersedia di rokkus?", IntentType.PRODUCT_INFO.value),
    ("berapa harga roti kukus rasa lotus biscoff?", IntentType.PRODUCT_INFO.value),
    ("ada varian roti asin apa aja ya kak?", IntentType.PRODUCT_INFO.value),
    ("rekomendasi roti manis yang paling best seller apa?", IntentType.PRODUCT_INFO.value),
    ("apakah ada roti isi keju coklat?", IntentType.PRODUCT_INFO.value),
    ("roti bakar ovomaltine keju harganya berapa?", IntentType.PRODUCT_INFO.value),
    ("bisa pilih metode kukus atau bakar?", IntentType.PRODUCT_INFO.value),
    ("apa bedanya roti srikaya sama roti greentea?", IntentType.PRODUCT_INFO.value),
    ("apakah ada varian telur sosis mayo?", IntentType.PRODUCT_INFO.value),
    ("minta daftar menu dan list harga dong", IntentType.PRODUCT_INFO.value),
    ("topping tambahannya apa saja yang ada?", IntentType.PRODUCT_INFO.value),
    ("apakah roti kukus beef mayo pedas atau tidak?", IntentType.PRODUCT_INFO.value),

    # 2. ORDER_REQUEST
    ("halo kak saya mau pesan roti kukus lotus biscoff 2 porsi", IntentType.ORDER_REQUEST.value),
    ("mau order coklat keju 1 sama beef mayo 2 ya", IntentType.ORDER_REQUEST.value),
    ("pesan roti bakar nutella 3 porsi antar ke cempaka putih", IntentType.ORDER_REQUEST.value),
    ("saya ingin membeli roti srikaya 5 biji", IntentType.ORDER_REQUEST.value),
    ("bisa pesan 4 porsi telur beef sosis kukus?", IntentType.ORDER_REQUEST.value),
    ("kak saya mau beli double beef 1 tambah keju slice 1", IntentType.ORDER_REQUEST.value),
    ("order sekarang ya kak, lotus biscoff 1 dan sosis mayo 2", IntentType.ORDER_REQUEST.value),
    ("mau order dong kak buat makan siang 3 bungkus", IntentType.ORDER_REQUEST.value),
    ("tolong pesankan ovomaltine keju 2 dan telur mayo 1", IntentType.ORDER_REQUEST.value),
    ("saya mau checkout pesanan roti strawberry 2", IntentType.ORDER_REQUEST.value),
    ("mau beli roti gandum dan selai lain", IntentType.ORDER_REQUEST.value),

    # 3. CUSTOMER_COMPLAINT
    ("roti yang saya terima kemarin agak gosong rotinya", IntentType.CUSTOMER_COMPLAINT.value),
    ("isi selai coklatnya kok sedikit sekali ya tidak seperti biasanya", IntentType.CUSTOMER_COMPLAINT.value),
    ("kecewa pesanan saya datang terlambat hampir 2 jam", IntentType.CUSTOMER_COMPLAINT.value),
    ("roti kukusnya dingin dan keras saat sampai", IntentType.CUSTOMER_COMPLAINT.value),
    ("pesanan saya salah kirim, pesan beef mayo kenapa dikasih coklat", IntentType.CUSTOMER_COMPLAINT.value),
    ("pelayanannya lama sekali tolong ditingkatkan kualitasnya", IntentType.CUSTOMER_COMPLAINT.value),
    ("saus mayonesnya rasanya agak asam basi ya kak", IntentType.CUSTOMER_COMPLAINT.value),
    ("kemasannya robek dan sausnya tumpah ke mana-mana", IntentType.CUSTOMER_COMPLAINT.value),
    ("saya komplain pesanan kurang 1 porsi belum masuk kantong", IntentType.CUSTOMER_COMPLAINT.value),
    ("rasanya tidak enak dan mengecewakan hari ini", IntentType.CUSTOMER_COMPLAINT.value),

    # 4. STOCK_SUMMARY
    ("bagaimana kondisi stok barang hari ini di toko?", IntentType.STOCK_SUMMARY.value),
    ("apakah ada bahan baku yang stoknya habis atau menipis?", IntentType.STOCK_SUMMARY.value),
    ("tolong berikan ringkasan ketersediaan inventaris roti hari ini", IntentType.STOCK_SUMMARY.value),
    ("barang apa saja yang butuh restock darurat sekarang?", IntentType.STOCK_SUMMARY.value),
    ("berapa sisa stok telur mayo dan srikaya di gudang?", IntentType.STOCK_SUMMARY.value),
    ("rekap ketersediaan stok produk safe vs low", IntentType.STOCK_SUMMARY.value),
    ("apakah stok tepung dan keju slice masih aman?", IntentType.STOCK_SUMMARY.value),
    ("laporan pemantauan stok harian untuk manajer", IntentType.STOCK_SUMMARY.value),
    ("status inventaris roti asin dan roti manis terkini", IntentType.STOCK_SUMMARY.value),

    # 5. OUT_OF_CONTEXT
    ("bagaimana cara membuat website menggunakan react dan node js?", IntentType.OUT_OF_CONTEXT.value),
    ("siapa nama presiden amerika serikat sekarang?", IntentType.OUT_OF_CONTEXT.value),
    ("tolong tuliskan puisi cinta romantis untuk pacar saya", IntentType.OUT_OF_CONTEXT.value),
    ("berapa ramalan cuaca jakarta hari ini apakah akan hujan?", IntentType.OUT_OF_CONTEXT.value),
    ("apa pendapatmu tentang pemilu politik dan pilpres?", IntentType.OUT_OF_CONTEXT.value),
    ("buatkan rumus excel untuk menghitung bunga pinjaman bank", IntentType.OUT_OF_CONTEXT.value),
    ("siapa pemenang liga champions tahun kemarin?", IntentType.OUT_OF_CONTEXT.value),
    ("bagaimana resep membuat rendang daging padang asli?", IntentType.OUT_OF_CONTEXT.value),
    ("rekomendasikan film bioskop aksi terbaik tahun ini", IntentType.OUT_OF_CONTEXT.value),
    ("cara memperbaiki motor mogok yang tidak bisa distarter", IntentType.OUT_OF_CONTEXT.value),
    ("jelaskan teori relativitas einstein dan fisika kuantum", IntentType.OUT_OF_CONTEXT.value),
    ("tuliskan kode python untuk machine learning linear regression", IntentType.OUT_OF_CONTEXT.value),
]


class IntentClassifierService:
    """Service klasifikasi intent percakapan menggunakan model machine learning terlatih."""

    def __init__(self):
        self.model: Pipeline = Pipeline([
            ("tfidf", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
            ("clf", MultinomialNB(alpha=0.1)),
        ])
        self._train()

    def _train(self):
        """Melatih model klasifikasi pada korpus percakapan ROKKUS."""
        texts = [x[0] for x in ROKKUS_INTENT_TRAINING_CORPUS]
        labels = [x[1] for x in ROKKUS_INTENT_TRAINING_CORPUS]
        self.model.fit(texts, labels)

    def classify(self, text: str) -> IntentClassificationResult:
        """Mengklasifikasikan teks masukan dan menghitung probabilitas tiap kelas intent."""
        clean_text = text.strip()
        if not clean_text:
            return IntentClassificationResult(
                intent=IntentType.OUT_OF_CONTEXT,
                confidence=1.0,
                probabilities={i.value: 0.0 for i in IntentType}
            )

        probs = self.model.predict_proba([clean_text])[0]
        classes = self.model.classes_

        prob_dict = {cls_name: round(float(prob), 4) for cls_name, prob in zip(classes, probs)}
        best_class = max(prob_dict, key=prob_dict.get)
        confidence = prob_dict[best_class]

        return IntentClassificationResult(
            intent=IntentType(best_class),
            confidence=confidence,
            probabilities=prob_dict,
            model_version="intent-classifier-tfidf-nb-v1"
        )
