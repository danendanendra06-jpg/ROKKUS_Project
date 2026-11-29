# DOKUMENTASI PENGUJIAN DASHBOARD ROKKUS

## 1. Identitas Pengujian

| Keterangan | Detail |
|---|---|
| Nama Proyek | Pengembangan Aplikasi Pengelolaan dan Pemantauan Stok Harian Terintegrasi pada UMKM ROKKUS Mardani Raya |
| Program | Asah 2026 – Data Science Specialist |
| ID Tim Capstone | A26-CS159 |
| Nama Dashboard | ROKKUS Mardani Raya – Stock Intelligence |
| Teknologi | Python, Streamlit, Pandas, Plotly |
| Periode Data | 1–30 September 2026 |
| Jenis Data | Dataset sintetis (dummy) |

## 2. Tujuan Pengujian

Pengujian dilakukan untuk memastikan fitur dashboard berjalan sesuai kebutuhan, proses pengolahan data menghasilkan informasi yang konsisten, serta setiap halaman dapat menampilkan informasi berdasarkan dataset yang digunakan.

## 3. Pengujian Fungsional

| ID | Fitur yang Diuji | Hasil Pengujian | Status |
|---|---|---|---|
| TC01 | Pencarian produk | Produk Lotus Biscoff berhasil ditemukan melalui pencarian | PASS |
| TC02 | Filter kategori | Produk berhasil difilter berdasarkan kategori Roti Manis | PASS |
| TC03 | Filter status stok | Produk dengan status Empty berhasil ditampilkan | PASS |
| TC04 | Pengurutan stok | Seluruh opsi pengurutan stok berhasil digunakan | PASS |
| TC05 | Filter jenis transaksi | Filter KELUAR menampilkan 184 transaksi dengan kuantitas 896 unit | PASS |
| TC06 | Filter tanggal | Filter periode 1–10 September 2026 berhasil diterapkan | PASS |
| TC07 | Filter produk transaksi | Lotus Biscoff menampilkan 8 transaksi KELUAR dengan kuantitas 39 unit | PASS |
| TC08 | Download transaksi | File CSV transaksi terfilter berhasil diunduh dan diperiksa | PASS |
| TC09 | Filter bahan baku | Selai Lotus Biscoff berhasil ditemukan dengan status Menipis | PASS |
| TC10 | Data Explorer | Dataset transaksi menampilkan 300 baris, 5 kolom, dan 0 sel kosong | PASS |
| TC11 | Upload CSV | File transaksi berhasil divalidasi dan digunakan sebagai dataset unggahan | PASS |
| TC12 | Mengembalikan dataset asli | Dashboard berhasil dikembalikan ke dataset bawaan | PASS |

## 4. Pengujian Konsistensi Data

### 4.1 Overview

| Indikator | Hasil yang Diharapkan | Hasil Dashboard | Status |
|---|---:|---:|---|
| Total Produk | 29 | 29 | PASS |
| Stok Awal | 608 | 608 | PASS |
| Stok Masuk | 620 | 620 | PASS |
| Stok Keluar | 896 | 896 | PASS |
| Stok Akhir | 332 | 332 | PASS |
| Produk Safe | 16 | 16 | PASS |
| Produk Low | 8 | 8 | PASS |
| Produk Empty | 5 | 5 | PASS |

### 4.2 Transaction Analysis

| Indikator | Hasil yang Diharapkan | Hasil Dashboard | Status |
|---|---:|---:|---|
| Transaksi MASUK | 116 | 116 | PASS |
| Transaksi KELUAR | 184 | 184 | PASS |
| Kuantitas MASUK | 620 | 620 | PASS |
| Kuantitas KELUAR | 896 | 896 | PASS |

### 4.3 Product Inventory

| Indikator | Hasil yang Diharapkan | Hasil Dashboard | Status |
|---|---:|---:|---|
| Produk ditampilkan | 29 | 29 | PASS |
| Total stok akhir | 332 | 332 | PASS |
| Produk Low | 8 | 8 | PASS |
| Produk Empty | 5 | 5 | PASS |

### 4.4 Raw Material Monitoring

| Indikator | Hasil yang Diharapkan | Hasil Dashboard | Status |
|---|---:|---:|---|
| Jumlah bahan baku | 18 | 18 | PASS |
| Bahan baku Aman | 14 | 14 | PASS |
| Bahan baku Menipis | 4 | 4 | PASS |
| Bahan baku Habis | 0 | 0 | PASS |

## 5. Validasi Perhitungan Stok

Perhitungan stok akhir menggunakan rumus:

Stok Akhir = Stok Awal + Stok Masuk - Stok Keluar

608 + 620 - 896 = 332 unit.

Hasil perhitungan sesuai dengan total stok akhir yang ditampilkan pada dashboard.

## 6. Kesimpulan Pengujian

Berdasarkan pengujian fungsional dan pemeriksaan konsistensi angka, fitur-fitur dashboard ROKKUS berhasil dijalankan sesuai skenario pengujian yang dilakukan.

Dashboard dapat menampilkan ringkasan stok, informasi produk, analisis transaksi, monitoring bahan baku, serta eksplorasi dan pembaruan dataset melalui upload CSV.

Hasil pengujian menunjukkan bahwa angka utama pada halaman Overview, Transaction Analysis, Product Inventory, dan Raw Material Monitoring sesuai dengan hasil validasi dataset.

## 7. Keterbatasan Data

Seluruh dataset yang digunakan merupakan data sintetis untuk kebutuhan pengembangan, analisis, dan pengujian aplikasi. Data tersebut bukan catatan transaksi maupun kondisi stok aktual UMKM ROKKUS Mardani Raya.

Dataset bahan baku merupakan estimasi sintetis berdasarkan asumsi stok dan pemetaan kebutuhan bahan (BOM) yang belum dikonfirmasi langsung oleh pemilik UMKM.

Oleh karena itu, hasil dashboard digunakan sebagai simulasi monitoring dan pendukung pengembangan aplikasi, bukan sebagai laporan kondisi operasional aktual UMKM.