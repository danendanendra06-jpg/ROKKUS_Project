# ROKKUS Stock Intelligence — Dashboard Data Science

Dashboard berbasis Streamlit untuk memantau stok produk jadi dan bahan baku pada UMKM **ROKKUS Mardani Raya**.

Dashboard ini merupakan bagian dari Capstone Project Asah 2026 (Data Science Specialist), Tim A26-CS159. Pengembangan dashboard bertujuan untuk membantu menampilkan informasi stok, memantau aktivitas transaksi, melihat kondisi persediaan, serta menyediakan fitur eksplorasi dan validasi dataset.

> **Penting:** Seluruh dataset yang digunakan merupakan **data sintetis (dummy)** untuk kebutuhan simulasi, pengembangan, dan pengujian aplikasi. Data bukan merupakan catatan transaksi atau kondisi stok aktual UMKM. Data bahan baku merupakan estimasi berdasarkan asumsi kebutuhan bahan dan Bill of Materials (BOM) sintetis yang belum dikonfirmasi oleh pemilik UMKM.

---

## 1. Teknologi yang Digunakan

Dashboard dikembangkan menggunakan teknologi berikut:

- **Python** — bahasa pemrograman utama.
- **Streamlit** — framework untuk membangun dashboard interaktif.
- **Pandas** — pengolahan, penggabungan, dan analisis dataset.
- **Plotly** — visualisasi data dan grafik interaktif.
- **CSV** — format penyimpanan dataset.

## 2. Dataset yang Digunakan

Dashboard menggunakan tiga kelompok dataset utama:

| Dataset | Jumlah Data | Keterangan |
|---|---:|---|
| Produk Jadi | 29 produk | Informasi produk dan kondisi stok |
| Transaksi Stok | 300 transaksi | Riwayat transaksi stok selama 1–30 September 2026 |
| Bahan Baku | 18 bahan baku | Informasi persediaan bahan baku berdasarkan estimasi sintetis |

Seluruh dataset telah melalui proses pemeriksaan dan pengolahan data sebelum digunakan pada dashboard.

### Ringkasan Data Stok Produk Jadi

| Indikator | Jumlah |
|---|---:|
| Stok Awal | 608 |
| Total Stok Masuk | 620 |
| Total Stok Keluar | 896 |
| Stok Akhir | 332 |
| Status Safe | 16 produk |
| Status Low | 8 produk |
| Status Empty | 5 produk |

Perhitungan stok akhir menggunakan rumus:

**Stok Akhir = Stok Awal + Total Masuk − Total Keluar**

### Ringkasan Data Bahan Baku

| Status | Jumlah |
|---|---:|
| Aman | 14 bahan baku |
| Menipis | 4 bahan baku |
| Habis | 0 bahan baku |

Angka-angka tersebut merupakan hasil pengolahan dataset sintetis, bukan kondisi operasional aktual UMKM.

## 3. Fitur dan Halaman Dashboard

Dashboard memiliki lima halaman utama:

### 3.1 Overview

Menampilkan ringkasan kondisi stok secara keseluruhan melalui:

- Delapan Key Performance Indicators (KPI).
- Total produk, stok awal, stok masuk, stok keluar, dan stok akhir.
- Distribusi status stok Safe, Low, dan Empty.
- Visualisasi stok masuk dan stok keluar berdasarkan kategori.
- Grafik stok akhir setiap produk.
- Insight otomatis berdasarkan hasil pengolahan data.
- Stock Alerts untuk menampilkan produk dengan kondisi stok Low dan Empty.

### 3.2 Product Inventory

Digunakan untuk melihat dan memantau persediaan produk jadi.

Fitur yang tersedia:

- Menampilkan daftar seluruh produk.
- Pencarian berdasarkan nama produk atau ID.
- Filter berdasarkan kategori produk.
- Filter berdasarkan status stok.
- Pengurutan data stok.
- Menampilkan informasi stok awal, stok masuk, stok keluar, dan stok akhir.
- Mengunduh data produk dalam format CSV.

### 3.3 Transaction Analysis

Digunakan untuk menganalisis aktivitas transaksi stok produk.

Fitur yang tersedia:

- Filter berdasarkan rentang tanggal.
- Filter berdasarkan produk.
- Filter berdasarkan jenis transaksi (MASUK dan KELUAR).
- Ringkasan jumlah transaksi dan kuantitas.
- Visualisasi tren transaksi harian.
- Perbandingan transaksi stok masuk dan keluar.
- Menampilkan Top 10 produk berdasarkan jumlah stok keluar.
- Mengunduh hasil transaksi yang telah difilter dalam format CSV.

### 3.4 Raw Material Monitoring

Digunakan untuk memantau persediaan bahan baku.

Fitur yang tersedia:

- Menampilkan daftar 18 bahan baku.
- Pencarian dan filter bahan baku.
- Menampilkan stok awal, total masuk, total keluar, dan stok akhir.
- Menampilkan batas minimum stok (min_stock).
- Distribusi status bahan baku.
- Visualisasi rasio stok terhadap minimum stok.
- Keterangan bahwa data bahan baku menggunakan estimasi sintetis.

### 3.5 Data Explorer

Digunakan untuk mengeksplorasi dan memeriksa kualitas dataset.

Fitur yang tersedia:

- Memilih dataset yang ingin diperiksa.
- Menampilkan jumlah baris dan kolom.
- Menampilkan tipe data setiap kolom.
- Memeriksa missing values.
- Menampilkan statistik deskriptif.
- Melihat preview dataset.
- Melakukan validasi terhadap seluruh dataset.
- Mengunggah dataset baru dalam format CSV.
- Menggunakan dataset hasil unggahan pada dashboard.
- Mengembalikan penggunaan dataset ke data asli.

## 4. Aturan Pengolahan dan Klasifikasi Data

### 4.1 Klasifikasi Status Stok Produk Jadi

Status stok utama yang digunakan pada dashboard berasal dari kolom `status_stok` pada file `dataset_stok_rokkus_final.csv`.

Aturan klasifikasinya:

| Status | Kondisi Stok Akhir |
|---|---|
| Empty | Stok akhir = 0 |
| Low | Stok akhir 1–5 |
| Safe | Stok akhir lebih dari 5 |

Kolom `min_stock` dari `dataset_produk_jadi_final.csv` hanya ditampilkan sebagai informasi. Skema klasifikasi Aman, Menipis, dan Habis pada dataset produk jadi tidak dicampurkan dengan skema Safe, Low, dan Empty yang digunakan sebagai status utama dashboard.

### 4.2 Klasifikasi Status Bahan Baku

Status bahan baku menggunakan skema tersendiri, yaitu:

- Aman
- Menipis
- Habis

Klasifikasi bahan baku tidak dicampurkan dengan klasifikasi status produk jadi karena keduanya merupakan objek persediaan yang berbeda.

### 4.3 Pengolahan Data Transaksi

Nama produk pada dataset transaksi diperoleh melalui penggabungan data menggunakan `product_id` dengan dataset master produk.

Penggabungan dilakukan dengan relasi many-to-one agar jumlah baris transaksi tetap 300 baris dan tidak terjadi penambahan baris akibat proses join.

### 4.4 Konsistensi Perhitungan Stok

Perhitungan stok produk menggunakan rumus:

`stok_akhir = stok_awal + total_masuk - total_keluar`

Stok produk jadi dan stok bahan baku tidak dijumlahkan karena keduanya memiliki objek dan satuan pengukuran yang berbeda.

Seluruh angka pada dashboard dihitung berdasarkan dataset CSV yang digunakan, bukan ditulis secara manual di dalam kode.

## 5. Upload dan Validasi Dataset

Fitur upload dataset tersedia pada halaman **Data Explorer**, melalui bagian:

**Perbarui Data (Upload CSV)**

Pengguna dapat memilih dataset yang ingin diperbarui, kemudian mengunggah file CSV sesuai struktur kolom yang dibutuhkan.

### Proses Validasi

Sebelum digunakan, file yang diunggah akan melalui pemeriksaan, antara lain:

- Kesesuaian kolom wajib.
- Tipe dan format data.
- Validitas nilai numerik.
- Format tanggal.
- Duplikasi ID.
- Validitas nilai status stok dan jenis transaksi.

Apabila terdapat ketidaksesuaian, dashboard akan menampilkan pesan kesalahan dan menolak file yang tidak memenuhi ketentuan validasi.

### Penggunaan Dataset Hasil Upload

Setelah file berhasil divalidasi:

1. Klik tombol **Gunakan data ini di dashboard**.
2. Dashboard akan menggunakan dataset hasil unggahan pada sesi browser.
3. Klik **Kembalikan ke data asli** untuk mengembalikan penggunaan dataset awal.

Catatan:

- File asli di folder `data/` tidak ditimpa atau diubah.
- Dataset hasil unggahan hanya berlaku selama sesi browser dan dapat hilang ketika halaman di-refresh.
- Setiap dataset diunggah secara terpisah.
- Perhitungan stok tidak otomatis dihitung ulang dari transaksi yang diunggah.
- Tab **Validasi Seluruh Dataset** digunakan untuk memeriksa konsistensi antardataset yang sedang digunakan.

## 6. Hasil Pengujian Dashboard

Pengujian dilakukan untuk memastikan fitur dashboard dapat berjalan sesuai fungsi yang dirancang.

Pengujian mencakup lima halaman utama, yaitu Overview, Product Inventory, Transaction Analysis, Raw Material Monitoring, dan Data Explorer.

### Ringkasan Hasil Pengujian

| No. | Fitur yang Diuji | Hasil |
|---|---|---|
| 1 | Tampilan ringkasan KPI Overview | PASS |
| 2 | Distribusi status stok dan Stock Alerts | PASS |
| 3 | Pencarian produk | PASS |
| 4 | Filter kategori dan status produk | PASS |
| 5 | Pengurutan stok produk | PASS |
| 6 | Filter jenis transaksi | PASS |
| 7 | Filter tanggal transaksi | PASS |
| 8 | Filter transaksi berdasarkan produk | PASS |
| 9 | Unduh hasil transaksi dalam CSV | PASS |
| 10 | Pencarian dan filter bahan baku | PASS |
| 11 | Eksplorasi dan preview dataset | PASS |
| 12 | Upload CSV, validasi, dan pemulihan dataset asli | PASS |

### Pemeriksaan Konsistensi Angka

Hasil pemeriksaan angka pada dashboard menunjukkan:

- Jumlah produk jadi: 29 produk.
- Stok awal: 608.
- Total stok masuk: 620.
- Total stok keluar: 896.
- Stok akhir: 332.
- Jumlah transaksi: 300 transaksi.
- Transaksi MASUK: 116 transaksi.
- Transaksi KELUAR: 184 transaksi.
- Jumlah bahan baku: 18 item.

Hasil perhitungan stok akhir sesuai dengan rumus yang digunakan pada proses pengolahan data.

Seluruh fitur yang tercantum dalam tabel pengujian telah diuji dan memperoleh hasil PASS berdasarkan pengujian dashboard.

### Dokumentasi Pengujian

Dokumentasi hasil pengujian dan bukti screenshot disimpan pada folder:

`documentation/`

Struktur dokumentasinya:

```text
documentation/
├── hasil_pengujian_dashboard.md
└── screenshots/
    ├── 01_overview_kpi.png
    ├── 02_overview_distribusi_stok.png
    ├── 03_overview_stock_alerts.png
    ├── 04_product_inventory.png
    ├── 05_product_search.png
    ├── 06_product_filter_empty.png
    ├── 07_transaction_summary.png
    ├── 08_transaction_date_filter.png
    ├── 09_transaction_product_filter.png
    ├── 10_raw_material_summary.png
    ├── 11_raw_material_search.png
    ├── 12_data_explorer_summary.png
    ├── 13_data_explorer_preview.png
    ├── 14_upload_csv_validation.png
    └── 15_restore_original_dataset.png
```

## 7. Struktur Folder Project

Dashboard berada di dalam folder `data/data-science/rokkus-dashboard/`. Dataset sumber tidak disimpan ulang di dalam folder dashboard. Seluruh dataset dibaca dari folder data kanonis milik Data Science agar tidak ada salinan CSV tambahan.

```text
ROKKUS_Project/
└── data/
    └── data-science/
        ├── data/
        │   ├── raw/
        │   │   └── transaksi_stok.csv
        │   └── processed/
        │       ├── dataset_stok_rokkus_final.csv
        │       ├── dataset_produk_jadi_final.csv
        │       └── dataset_bahan_baku_final.csv
        └── rokkus-dashboard/
            ├── app.py
            ├── requirements.txt
            ├── README.md
            ├── .streamlit/
            │   └── config.toml
            ├── assets/
            │   └── style.css
            ├── documentation/
            │   ├── hasil_pengujian_dashboard.md
            │   └── screenshots/
            ├── utils/
            │   ├── data.py
            │   ├── insights.py
            │   ├── state.py
            │   └── ui.py
            └── views/
                ├── data_explorer.py
                ├── overview.py
                ├── product_inventory.py
                ├── raw_material.py
                └── transaction_analysis.py
```

Keterangan:

| File/Folder | Fungsi |
|---|---|
| `app.py` | Entry point aplikasi dan navigasi sidebar |
| `requirements.txt` | Daftar library Python yang dibutuhkan |
| `.streamlit/config.toml` | Konfigurasi tema dashboard |
| `assets/style.css` | Pengaturan tampilan dan CSS custom |
| `../data/raw/` | Dataset transaksi sumber yang dibaca dashboard |
| `../data/processed/` | Dataset final produk jadi dan bahan baku yang dibaca dashboard |
| `documentation/` | Dokumentasi pengujian dan screenshot |
| `utils/` | Fungsi pembacaan, validasi, pengolahan data, dan komponen UI |
| `views/` | Halaman-halaman dashboard |

Lokasi dataset ditentukan secara relatif dari file `utils/data.py`, sehingga dashboard tetap membaca folder data kanonis meskipun dijalankan dari direktori dashboard. File CSV tidak perlu disalin ke dalam `rokkus-dashboard/`.

## 8. Cara Menjalankan Dashboard

### 8.1 Prasyarat

Sebelum menjalankan aplikasi, pastikan perangkat sudah memiliki:

- Windows.
- Python versi 3.10 atau lebih baru.
- Visual Studio Code.
- Koneksi internet untuk instalasi library dan pemuatan Google Fonts.

Saat instalasi Python, disarankan untuk mencentang opsi **Add Python to PATH**.

### 8.2 Langkah Menjalankan Aplikasi

1. Ekstrak folder project `rokkus-dashboard`.
2. Buka Visual Studio Code.
3. Pilih **File → Open Folder**.
4. Pilih folder `rokkus-dashboard`.
5. Buka terminal melalui **Terminal → New Terminal**.

Buat virtual environment:

```bash
python -m venv .venv
```

Jika perintah `python` tidak dikenali, gunakan:

```bash
py -m venv .venv
```

Aktifkan virtual environment:

```bash
.venv\Scripts\activate
```

Jika muncul pesan bahwa eksekusi script dinonaktifkan, jalankan perintah berikut melalui PowerShell:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Kemudian ulangi perintah aktivasi virtual environment.

Pasang seluruh library yang dibutuhkan:

```bash
pip install -r requirements.txt
```

Jalankan dashboard:

```bash
streamlit run app.py
```

Jika perintah `streamlit` tidak dikenali, gunakan:

```bash
py -m streamlit run app.py
```

Setelah berhasil dijalankan, dashboard dapat diakses melalui browser pada alamat:

`http://localhost:8501`

Untuk menghentikan aplikasi, tekan **Ctrl + C** pada terminal.

### 8.3 Menggunakan Port Alternatif

Apabila port 8501 sedang digunakan, jalankan dashboard menggunakan port lain:

```bash
streamlit run app.py --server.port 8502
```

Kemudian akses:

`http://localhost:8502`

## 9. Pemecahan Masalah

Beberapa kendala yang mungkin muncul saat menjalankan dashboard:

**1. Perintah Streamlit tidak dikenali**

Pastikan virtual environment sudah aktif dan seluruh library berhasil diinstal. Jika masih mengalami kendala, gunakan:

```bash
py -m streamlit run app.py
```

**2. Perintah Python tidak dikenali**

Coba gunakan perintah `py` sebagai alternatif dari `python`.

**3. Font dashboard tidak tampil**

Font menggunakan Google Fonts sehingga membutuhkan koneksi internet. Jika tidak tersedia, dashboard tetap dapat menggunakan font sistem.

**4. Port 8501 sudah digunakan**

Gunakan port alternatif, misalnya:

```bash
streamlit run app.py --server.port 8502
```

**5. Upload dataset gagal**

Periksa kembali format CSV, nama kolom, tipe data, dan struktur dataset yang diunggah agar sesuai dengan ketentuan validasi.

## 10. Batasan dan Pengembangan Selanjutnya

Dashboard saat ini dikembangkan sebagai aplikasi Streamlit yang berdiri sendiri dan belum terintegrasi langsung dengan aplikasi web Full-stack.

Beberapa batasan dan peluang pengembangan selanjutnya meliputi:

- Mengintegrasikan dashboard dengan aplikasi web Full-stack.
- Menghubungkan dashboard dengan database utama agar pembaruan data dapat dilakukan secara terpusat.
- Menggunakan data transaksi dan stok aktual UMKM apabila sudah tersedia dan mendapatkan persetujuan pemilik.
- Memperbarui perhitungan stok secara otomatis berdasarkan transaksi terbaru.
- Mengembangkan analisis prediktif untuk membantu memperkirakan kebutuhan stok.
- Menambahkan fitur pemantauan stok dan notifikasi secara lebih lanjut.

Opsi integrasi yang dapat dipertimbangkan adalah melakukan deployment dashboard ke Streamlit Community Cloud atau server yang sesuai, kemudian menghubungkannya dengan aplikasi web melalui mekanisme integrasi yang disepakati bersama tim Full-stack.

---

## 11. Penutup

ROKKUS Stock Intelligence merupakan dashboard yang dikembangkan untuk mendukung proses pengelolaan dan pemantauan stok produk jadi serta bahan baku pada UMKM ROKKUS Mardani Raya.

Melalui fitur ringkasan stok, analisis transaksi, pemantauan bahan baku, eksplorasi data, visualisasi, dan validasi dataset, dashboard diharapkan dapat membantu menyajikan informasi persediaan secara lebih terstruktur dan mudah dipahami.

Seluruh hasil yang ditampilkan masih menggunakan data sintetis sehingga perlu dilakukan penyesuaian dan validasi lebih lanjut apabila nantinya digunakan dengan data operasional aktual UMKM.

**Project:** ROKKUS Stock Intelligence  
**Program:** Capstone Asah 2026 — Data Science Specialist  
**Tim:** A26-CS159