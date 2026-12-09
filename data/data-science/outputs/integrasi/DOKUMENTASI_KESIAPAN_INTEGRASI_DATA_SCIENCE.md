# Dokumentasi Kesiapan Integrasi Data Science
## Proyek Capstone UMKM ROKKUS Mardani Raya

**Lokasi tujuan:** `data/data-science/outputs/integrasi/`  
**Nama file:** `DOKUMENTASI_KESIAPAN_INTEGRASI_DATA_SCIENCE.md`  
**Status:** Keluaran Data Science siap diserahkan untuk koordinasi; integrasi backend/dashboard belum dikonfirmasi.

## 1. Tujuan dan ruang lingkup

Dokumen ini menjadi bahan serah-terima hasil Data Science kepada tim Full-stack. Cakupannya adalah master bahan baku, validasi dan analisis stok aktual, keluaran JSON, kebutuhan pemetaan data, rekomendasi dashboard, serta keterbatasan data.

Implementasi endpoint API, perubahan database, dan pengambilan data oleh frontend tetap menjadi tanggung jawab tim Full-stack.

## 2. Keluaran yang tersedia

| Keluaran | Lokasi |
|---|---|
| Rekap stok bulanan aktual | `revisi-data-bahan-baku/07_ANALISIS_STOK_AKTUAL/rekap_stok_bulanan_aktual_2026-12.csv` |
| Hasil validasi rekap | `revisi-data-bahan-baku/07_ANALISIS_STOK_AKTUAL/hasil_validasi_rekap_stok_aktual.csv` |
| Analisis stok aktual | `revisi-data-bahan-baku/07_ANALISIS_STOK_AKTUAL/analisis_stok_bahan_baku_aktual.csv` |
| Temuan dan rekomendasi | `revisi-data-bahan-baku/07_ANALISIS_STOK_AKTUAL/temuan_dan_rekomendasi_stok.md` |
| JSON integrasi | `outputs/integrasi/hasil_analisis_stok_bahan_baku_aktual.json` |
| README JSON | `outputs/integrasi/README_INTEGRASI_DATA_SCIENCE.md` |

JSON adalah keluaran analisis/informasi, bukan sumber transaksi langsung. Keberadaan JSON belum berarti API atau dashboard telah menggunakannya.

## 3. Master bahan baku

| ID | Nama bahan baku | Satuan |
|---|---|---|
| RM001 | Roti | pcs |
| RM002 | Selai | pcs |
| RM003 | Bungkus roti | pcs |
| RM004 | Butter/Margarine | pcs |
| RM005 | Susu kental manis | pcs |

Master ini menjadi acuan identitas bahan baku pada keluaran analisis. Item `Beef`, `Sausage`, `Chicken eggs`, `SQ`, `Cheese slice`, `Paper`, dan `Milk` yang muncul dalam laporan harian tidak otomatis termasuk atau terpetakan ke lima master tersebut. Pemetaan `Paper` ke `Bungkus roti` dan `Milk` ke `Susu kental manis` masih perlu dikonfirmasi UMKM.

Data topping pada mock frontend juga bukan pengganti master bahan baku aktual.

## 4. Aturan operasional yang diketahui

- Pembelian umumnya dilakukan bulanan.
- Target pembelian sekitar 50–70 pcs berlaku untuk gabungan lima bahan baku, bukan per item.
- Buffer/perkiraan tambahan adalah 2 pcs per bahan; total lima item 10 pcs.
- Perkiraan stok minimum sekitar 15 pcs masih indikatif dan belum menjadi batas minimum resmi.
- Pembelian tambahan dilakukan saat stok menipis atau habis.
- Barang keluar dicatat harian melalui laporan penjualan.
- Rekap bulanan digunakan untuk memperkirakan pemakaian dan pembelian bulan berikutnya.
- Belum ada resep atau takaran pemakaian bahan yang tetap untuk setiap produk.

Informasi operasional tersebut bukan angka stok aktual dan tidak boleh diisikan sebagai transaksi.

## 5. Hasil validasi dan analisis aktual

Periode rekap yang disiapkan adalah Desember 2026. Catatan operasional aktual yang tersedia masih terbatas, termasuk laporan tanggal 7 Desember 2026. Data belum mencukupi untuk menghitung tren bulanan.

Validasi yang telah dilakukan:
- Terdapat lima record master bahan baku.
- ID bahan baku unik.
- Buffer 2 pcs diterapkan per item, total 10 pcs.
- Stok awal, barang masuk, barang keluar, dan stok akhir belum tersedia secara lengkap untuk seluruh item.
- Delapan pemeriksaan validasi berstatus PASS. Status PASS tidak berarti seluruh nilai stok diketahui; validasi juga memastikan nilai yang belum tersedia tidak diisi dengan angka rekaan.

Temuan utama:
1. Butter/Margarine memiliki catatan barang keluar 2 pcs pada 7 Desember 2026.
2. Jumlah stok Roti belum tersedia.
3. Belum ada transaksi terverifikasi untuk Selai.
4. `Paper` belum dikonfirmasi sebagai Bungkus roti.
5. `Milk` belum dikonfirmasi sebagai Susu kental manis.
6. Beberapa jumlah pembelian tambahan tidak dicantumkan.
7. Satu catatan harian belum cukup untuk menghitung tren, pola pemakaian, atau prediksi kebutuhan bulanan.

**Nilai kosong/null berarti data belum tersedia atau belum terverifikasi, bukan nol.**

## 6. Struktur keluaran JSON

File utama: `outputs/integrasi/hasil_analisis_stok_bahan_baku_aktual.json`

JSON memuat metadata proyek/periode, keterangan basis data aktual, referensi sumber, lima bahan baku berdasarkan ID master, ringkasan rekap dan analisis, konteks operasional, temuan, rekomendasi, serta penanda kualitas data.

Nilai yang belum diketahui harus tetap `null`/kosong sesuai struktur. Jangan mengubahnya menjadi `0`, karena maknanya berbeda. Prediksi belum dilakukan karena riwayat aktual belum memadai.

## 7. Usulan kontrak data untuk disepakati

Tabel berikut adalah usulan kebutuhan pemetaan, bukan spesifikasi API final. Nama field, tipe data, format tanggal, dan endpoint harus disepakati dengan Full-stack.

| Kelompok | Informasi yang dibutuhkan | Catatan |
|---|---|---|
| Identitas | `material_id`, `material_name`, `unit` | Gunakan ID RM001–RM005 |
| Periode | `period` atau tanggal pencatatan | Format harus konsisten |
| Stok awal | `opening_stock` | Null jika belum tercatat |
| Barang masuk | `incoming_qty` | Berdasarkan jumlah pembelian aktual |
| Barang keluar | `outgoing_qty` | Berdasarkan catatan aktual |
| Stok akhir | `ending_stock` | Hitung hanya jika komponennya tersedia |
| Buffer | `buffer_qty` | Konteks operasional 2 pcs per bahan |
| Stok minimum | `minimum_stock` | Jangan tetapkan sebelum dikonfirmasi |
| Kualitas data | `data_status` atau flag kualitas | Bedakan lengkap, belum lengkap, belum terverifikasi |
| Sumber | `source` | Agar asal data dapat ditelusuri |

Rumus stok akhir hanya boleh digunakan jika semua komponennya tersedia:

`stok_akhir = stok_awal + barang_masuk - barang_keluar`

Jika salah satu komponen belum diketahui, stok akhir tidak boleh dipaksakan menjadi angka.

### Kebutuhan operasi API yang dapat dipertimbangkan

- Mengambil master bahan baku.
- Mengambil rekap stok berdasarkan periode.
- Mengambil riwayat barang masuk dan barang keluar.
- Mengambil hasil analisis/temuan Data Science.
- Mengambil status kelengkapan data.

Nama endpoint, metode HTTP, autentikasi, skema database, dan format respons merupakan keputusan Full-stack dan belum ditetapkan di dokumen ini.

## 8. Rekomendasi tampilan dashboard

Setelah sumber dan pemetaan disepakati, dashboard dapat menampilkan:
1. Lima bahan baku beserta ID dan satuan.
2. Stok awal, barang masuk, barang keluar, dan stok akhir hanya jika tersedia.
3. Penanda data belum lengkap untuk nilai kosong.
4. Catatan barang keluar Butter/Margarine sebanyak 2 pcs pada 7 Desember 2026.
5. Buffer 2 pcs per bahan sebagai informasi terpisah dari stok aktual.
6. Target pembelian gabungan 50–70 pcs sebagai konteks, bukan target per bahan.
7. Temuan dan rekomendasi Data Science.
8. Keterangan bahwa prediksi belum tersedia karena data historis belum memadai.

Jangan menampilkan status “Aman”, “Hampir Habis”, atau “Habis” untuk bahan yang stok aktualnya belum diketahui. Jangan membuat grafik tren atau prediksi dari satu catatan harian.

## 9. Pembedaan data aktual dan simulasi frontend

`frontend/src/mocks/seed.js` berisi mock data seperti stok produk jadi Roti Hijau Pandan, daftar menu, topping/pembelian topping, dan transaksi penjualan simulasi.

Data tersebut bukan catatan aktual lima bahan baku. Stok produk jadi Roti Hijau Pandan tidak sama dengan stok bahan baku `RM001 Roti`.

Karena itu:
- Jangan gabungkan mock topping dengan master bahan baku tanpa pemetaan yang disetujui.
- Jangan mengganti data mock frontend secara sepihak dari sisi Data Science.
- Jangan menyatakan dashboard sudah memakai JSON sebelum ada implementasi dan pengujian bersama.

## 10. Hal yang perlu dikonfirmasi

- Apakah `Paper` berarti Bungkus roti?
- Apakah `Milk` berarti Susu kental manis?
- Apakah satuan `pcs` sudah benar untuk kelima bahan?
- Berapa stok awal dan stok akhir aktual setiap bahan?
- Berapa kuantitas pembelian tambahan yang belum dicatat?
- Apakah perkiraan stok minimum 15 pcs akan ditetapkan sebagai aturan resmi?
- Bagaimana struktur tabel dan endpoint backend?
- Apakah Full-stack akan memakai JSON sebagai informasi awal atau memindahkan data relevan ke database/API?

## 11. Status kesiapan

| Area | Status |
|---|---|
| Master lima bahan baku | Tersedia |
| Validasi rekap stok aktual | Selesai untuk data yang tersedia |
| Analisis temuan dan rekomendasi | Tersedia |
| JSON keluaran Data Science | Tersedia dan telah divalidasi |
| Pemetaan dengan mock frontend | Belum disepakati |
| Kontrak API/database | Menunggu koordinasi Full-stack |
| Integrasi backend | Belum dikonfirmasi |
| Integrasi dashboard | Belum dikonfirmasi |
| Prediksi kebutuhan stok | Belum dilakukan; data historis belum cukup |

## 12. Langkah serah-terima

1. Aini dan Bintang menyerahkan JSON, CSV analisis, hasil validasi, dan dokumen ini kepada Full-stack.
2. Data Science dan Full-stack menyepakati ID, field, satuan, nilai null, dan sumber data.
3. Full-stack menetapkan kontrak API/database dan cara memanfaatkan JSON.
4. Integrasi dilakukan oleh pemilik komponen backend/dashboard.
5. Kedua tim memeriksa tampilan terhadap sumber aktual dan memastikan nilai kosong tidak ditafsirkan sebagai nol.
6. Setelah data operasional bertambah dan tervalidasi, Data Science dapat memperbarui analisis dan mempertimbangkan analisis tren/prediksi.

---

**Kesimpulan:** Analisis stok bahan baku aktual dan keluaran JSON dari Data Science telah disiapkan untuk diserahkan. Integrasi aplikasi belum dinyatakan selesai karena pemetaan data, kontrak API/database, dan implementasi masih perlu dikoordinasikan dengan Full-stack. Nilai yang belum didukung catatan aktual harus tetap ditandai belum tersedia.
