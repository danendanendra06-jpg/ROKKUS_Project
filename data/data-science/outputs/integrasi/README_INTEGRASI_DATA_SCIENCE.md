# Dokumentasi Integrasi Data Science ROKKUS

## 1. Tujuan

Dokumen ini menjelaskan output hasil analisis stok bahan baku aktual
UMKM ROKKUS yang disiapkan untuk kebutuhan integrasi aplikasi.

## 2. File Output

Nama file:
- hasil_analisis_stok_bahan_baku_aktual.json

Format:
- JSON

Basis data:
- Aktual

Periode analisis:
- Desember 2026

Tanggal catatan operasional:
- 7 Desember 2026

## 3. Struktur Data

### metadata
Berisi informasi proyek, periode analisis, sumber data,
basis data, dan status prediksi.

### master_bahan_baku
Berisi lima bahan baku yang telah dikonfirmasi UMKM:
- RM001 - Roti
- RM002 - Selai
- RM003 - Bungkus roti
- RM004 - Butter/Margarine
- RM005 - Susu kental manis

Informasi stok yang disediakan meliputi:
- stok_minimum_pcs
- stok_awal_pcs
- total_masuk_pcs
- total_keluar_pcs
- stok_akhir_pcs
- cadangan_pcs
- barang_keluar_tercatat_pcs
- barang_masuk_tercatat_pcs
- status_analisis

### ringkasan_operasional
Berisi aturan operasional:
- Target pembelian gabungan 50-70 pcs.
- Cadangan 2 pcs per bahan baku.
- Total cadangan 10 pcs.
- Stok minimum indikatif sekitar 15 pcs.

### temuan_analisis
Berisi temuan berdasarkan catatan operasional aktual.

### rekomendasi
Berisi rekomendasi perbaikan pencatatan dan perencanaan stok.

### kualitas_data
Berisi status kelengkapan data dan keterbatasan analisis.

## 4. Interpretasi Nilai

- Angka 0 berarti nilai nol yang benar-benar tercatat.
- Null berarti data belum tersedia atau belum dapat dihitung.
- Status analisis harus digunakan untuk memahami kondisi setiap bahan baku.

## 5. Keterbatasan Data

Data aktual yang tersedia baru mencakup catatan 7 Desember 2026.
Stok awal, total pembelian masuk, total pengeluaran bulanan,
dan stok akhir belum tersedia secara lengkap.

Butter/Margarine memiliki catatan pengeluaran 2 pcs.

Belum tersedia data historis yang cukup untuk menghitung tren
penggunaan bulanan atau membuat prediksi kebutuhan stok.

## 6. Ketentuan Integrasi

1. Backend dapat membaca file JSON sebagai sumber informasi analisis.
2. Nilai null tidak boleh otomatis diubah menjadi nol.
3. Data aktual tidak boleh dicampur dengan data sintetis.
4. Rekomendasi pembelian harus mempertimbangkan kelengkapan data.
5. Output ini merupakan hasil analisis, bukan sumber transaksi stok berjalan.
6. Struktur endpoint dan database perlu disepakati bersama tim Full-stack.

## 7. Status

Output JSON telah melewati enam pemeriksaan validasi dasar:
- Jumlah bahan baku tepat lima.
- ID bahan baku unik.
- Basis data aktual.
- Total cadangan 10 pcs.
- Pengeluaran Butter/Margarine 2 pcs.
- Stok awal belum tersedia untuk seluruh bahan baku.

Dokumen ini merupakan rancangan awal integrasi Data Science ROKKUS.
