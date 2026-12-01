"""Modul ekstraksi pesanan pelanggan dari percakapan WhatsApp.

Mengekstrak:
- Nama produk (dicocokkan dengan 29 master produk resmi ROKKUS)
- Jumlah porsi
- Validasi harga dan kalkulasi subtotal
- Memastikan aturan: 'requires_owner_confirmation=True' dan tidak memotong stok otomatis.
"""

import re
from typing import List, Tuple
from ..schemas.rag_whatsapp import ExtractedOrderItem, OrderExtractionResult
from .rag_service import OFFICIAL_ROKKUS_KNOWLEDGE_BASE


class OrderExtractorService:
    """Service ekstraksi dan validasi pesanan dari teks percakapan."""

    def __init__(self):
        # Bangun peta pencocokan nama produk
        self.products_catalog = {}
        for doc in OFFICIAL_ROKKUS_KNOWLEDGE_BASE:
            if doc.price and doc.price > 0:
                self.products_catalog[doc.title.lower()] = {
                    "id": doc.doc_id,
                    "title": doc.title,
                    "price": float(doc.price),
                    "category": doc.category
                }

    def extract_order(self, text: str, customer_name: str = "Pelanggan", customer_phone: str = "-") -> OrderExtractionResult:
        """Mengekstrak produk dan kuantitas dari teks bebas pesanan pelanggan."""
        extracted_items: List[ExtractedOrderItem] = []
        text_lower = text.lower()

        # Iterasi seluruh produk resmi di katalog
        for p_key, p_info in self.products_catalog.items():
            # Cari apakah nama produk ada di teks
            if p_key in text_lower:
                # Cari pola angka di dekat nama produk (misal: "lotus biscoff 2" atau "2 porsi lotus biscoff")
                qty = 1
                # Pola 1: [nama produk] [angka] (cth: lotus biscoff 2)
                pattern_after = re.search(rf"{re.escape(p_key)}\s+(\d+)", text_lower)
                # Pola 2: [angka] [satuan]? [nama produk] (cth: 2 porsi lotus biscoff atau 2 lotus biscoff)
                pattern_before = re.search(rf"(\d+)\s*(?:porsi|buah|biji|bungkus|pack)?\s*{re.escape(p_key)}", text_lower)

                if pattern_after:
                    qty = int(pattern_after.group(1))
                elif pattern_before:
                    qty = int(pattern_before.group(1))

                qty = max(1, min(qty, 100)) # batasan rasional 1 - 100 porsi
                subtotal = qty * p_info["price"]

                extracted_items.append(ExtractedOrderItem(
                    product_name=p_key,
                    matched_product_name=p_info["title"],
                    product_id=p_info["id"],
                    quantity=qty,
                    unit_price=p_info["price"],
                    subtotal=subtotal,
                    is_valid_product=True
                ))

        total_amount = sum(item.subtotal for item in extracted_items)
        is_complete = len(extracted_items) > 0

        return OrderExtractionResult(
            customer_name=customer_name,
            customer_phone=customer_phone,
            items=extracted_items,
            total_amount=total_amount,
            order_notes=text.strip(),
            is_complete=is_complete,
            requires_owner_confirmation=True  # Selalu True: tidak pernah memotong stok otomatis
        )
