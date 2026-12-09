# Data Science - ROKKUS Mardani Raya

## Latar Belakang dan Peran Data

**UMKM:** ROKKUS Mardani Raya

**Solusi tim:** Pengembangan Aplikasi Pengelolaan dan Pemantauan Stok Harian Terintegrasi pada UMKM ROKKUS Mardani Raya.

**Masalah yang diselesaikan:** Pencatatan dan pembaruan data operasional ROKKUS saat ini masih dilakukan secara manual menggunakan Microsoft Excel dan catatan lainnya. Kondisi ini menjadi dasar pengembangan aplikasi pengelolaan dan pemantauan stok harian, agar produk atau bahan yang menipis dapat diketahui lebih awal sebelum terlambat melakukan pengisian ulang stok.

**Peran data dalam solusi:**

1. Mengubah catatan stok awal, stok masuk, dan stok keluar menjadi stok akhir yang dapat dipantau setiap saat.
2. Mengklasifikasikan status stok (Safe, Low, Empty) sebagai peringatan dini untuk produk yang perlu segera diisi ulang.
3. Menyediakan data siap pakai untuk dasbor dan aplikasi web (tim Full-stack).
4. Menyediakan dataset berlabel dan data dictionary untuk fitur AI (tim Gen AI).

**Catatan data:** data primer UMKM belum tersedia, sehingga digunakan **dataset sintetis** periode 1--30 September 2026. Hasil analisis hanya untuk pengembangan dan pengujian, bukan kondisi stok aktual UMKM.

## 1. Deskripsi Project

Bagian Data Science mendukung pengembangan aplikasi pengelolaan dan pemantauan stok harian terintegrasi pada UMKM ROKKUS Mardani Raya. Pekerjaan mencakup penyusunan dataset produk jadi dan bahan baku, simulasi pergerakan stok, pengolahan data, Exploratory Data Analysis (EDA), klasifikasi status stok berbasis aturan, visualisasi, dan pengujian fungsional.

## 2. Tujuan

- Menyusun dataset produk jadi dan bahan baku untuk kebutuhan project.
- Menyiapkan data sintetis stok awal dan transaksi stok.
- Menghitung stok akhir berdasarkan stok awal, stok masuk, dan stok keluar.
- Menganalisis distribusi stok dan pergerakan stok.
- Mengelompokkan status stok produk jadi menjadi Safe, Low, dan Empty menggunakan aturan simulasi.
- Melakukan eksplorasi dan visualisasi data untuk mendukung analisis persediaan.
- Menyiapkan dataset hasil pengolahan dan file pendukung integrasi aplikasi.

## 3. Teknologi

- Python dan Google Colab
- Pandas dan NumPy
- Matplotlib

## 4. Struktur Folder

Struktur berikut mengikuti kondisi folder yang tersedia pada repository.

```text
data-science/
 ├── data/
 │   ├── raw/                         # Dataset sumber untuk proses Data Preparation
 │   ├── dictionary/                  # Data dictionary dataset utama
 │   └── processed/                   # Dataset hasil pengolahan/final yang digunakan aplikasi
 ├── notebooks/
 │   ├── ROKKUS_Data_Preparation.ipynb
 │   └── ROKKUS_Data_Science.ipynb
 ├── outputs/
 │   ├── visualisasi/                 # 8 file visualisasi EDA
 │   ├── pengujian/                   # 2 file hasil pengujian dataset/fungsional
 │   ├── integrasi/                   # Dokumentasi dan hasil analisis untuk integrasi
 │   └── dashboard_summary_rokkus.csv
 ├── revisi-data-bahan-baku/          # File revisi, validasi, dan analisis bahan baku
 │   ├── 01_MASTER_DAN_REFERENSI/
 │   ├── 02_DATA_OPERASIONAL_AKTUAL/
 │   ├── 03_TEMPLATE_DAN_SIMULASI/
 │   ├── 04_DOKUMENTASI/
 │   ├── 05_SIMULASI_UJI/
 │   ├── 06_HASIL_SELEKSI/
 │   └── 07_ANALISIS_STOK_AKTUAL/
 ├── rokkus-dashboard/
 │   ├── .streamlit/
 │   ├── assets/
 │   ├── documentation/
 │   │   └── screenshots/
 │   ├── utils/
 │   ├── views/
 │   ├── app.py
 │   ├── README.md
 │   └── requirements.txt
 ├── requirements.txt
 └── README.md
```

### Pengelompokan File

- **Data sumber:** `data/raw/` menyimpan master produk, stok awal, dan transaksi stok yang digunakan pada proses Data Preparation.
- **Data hasil pengolahan:** `data/processed/` menyimpan dataset produk jadi, bahan baku, stok, klasifikasi, dan ringkasan yang menjadi sumber data utama dashboard atau integrasi.
- **Revisi dan validasi bahan baku:** `revisi-data-bahan-baku/` menyimpan master/referensi revisi, data operasional aktual yang tersedia, template, dokumentasi audit, hasil seleksi, serta analisis stok aktual. Folder ini dipisahkan dari dataset sintetis utama agar konteks data aktual dan data simulasi tidak tercampur.
- **Arsip kandidat:** kandidat referensi yang tidak relevan tetap disimpan secara teridentifikasi pada `revisi-data-bahan-baku/01_MASTER_DAN_REFERENSI/04_arsip_kandidat_selai_tidak_relevan.csv`; file ini bukan dataset final.
- **Output:** `outputs/visualisasi/`, `outputs/pengujian/`, dan `outputs/integrasi/` memisahkan hasil berdasarkan jenis pemakaiannya.
- **Dashboard:** `rokkus-dashboard/` berisi aplikasi Streamlit, komponen tampilan, dokumentasi pengujian, dan fungsi pembacaan/pengolahan data. Dataset tidak disalin lagi ke folder dashboard; dashboard membaca sumber dari `data/raw/` dan `data/processed/`.

Tidak dibuat folder arsip umum baru karena pada struktur repository saat ini tidak ditemukan kumpulan file lama terpisah yang aman untuk dipindahkan tanpa pemeriksaan penggunaan. File revisi dan kandidat arsip yang memang teridentifikasi tetap dipertahankan pada folder revisi.

## 5. Notebook

Folder `notebooks/` berisi dua notebook dengan tujuan dan sumber data yang berbeda:

- **`ROKKUS_Data_Preparation.ipynb`**: berfokus pada penyusunan dataset sintetis untuk simulasi stok produk jadi ROKKUS. Tahapannya meliputi pembuatan master produk, stok awal dan transaksi, pemeriksaan kualitas data, preprocessing dan perhitungan stok akhir, klasifikasi status stok berbasis aturan (Safe/Low/Empty), EDA, visualisasi, evaluasi, serta pengujian fungsional.
- **`ROKKUS_Data_Science.ipynb`**: berisi dua kelompok analisis yang dipisahkan secara jelas. Pertama, eksplorasi dataset publik inventaris sebagai referensi untuk memahami konsep pergerakan stok dan reorder point. Kedua, pemeriksaan kualitas, EDA, visualisasi, dan pengujian dataset sintetis ROKKUS, termasuk dataset produk jadi dan bahan baku. Dataset publik hanya digunakan sebagai referensi pembelajaran; data dan hasil dari dataset publik tidak dianggap sebagai data operasional ROKKUS.

Dengan demikian, notebook Data Preparation mendokumentasikan proses pembentukan dan pengolahan data simulasi, sedangkan notebook Data Science mendokumentasikan analisis dataset referensi publik dan analisis lanjutan terhadap dataset sintetis ROKKUS.

## 6. Dataset dan Batasan

Project ini menggunakan dataset sintetis untuk mendukung pengembangan dan pengujian sistem pengelolaan stok UMKM ROKKUS Mardani Raya.

Dataset yang digunakan mencakup:

- Dataset produk jadi yang disusun berdasarkan daftar menu untuk kebutuhan project.
- Dataset bahan baku yang berisi informasi persediaan bahan baku untuk simulasi pemantauan stok.
- Dataset transaksi produk yang digunakan untuk menggambarkan pergerakan stok produk jadi.

Data stok awal dan transaksi dibuat secara sintetis karena data operasional atau transaksi aktual tidak tersedia untuk pengolahan ini.

Cara pembuatan data sintetis produk jadi (notebook `ROKKUS_Data_Preparation.ipynb`):

- **Master produk:** 29 produk disusun berdasarkan daftar menu ROKKUS (kode produk, nama, kategori, dan harga).
- **Stok awal:** dibangkitkan secara acak dengan Python (`numpy`, seed 42), berupa bilangan bulat 10 sampai 30 unit per produk dengan tanggal acuan 2026-09-01.
- **Transaksi:** 300 transaksi dibangkitkan secara acak (seed 42), tersebar merata pada 1--30 September 2026. Produk dipilih acak, jenis transaksi MASUK (peluang 35%) dan KELUAR (peluang 65%), dengan jumlah 1 sampai 10 unit. Transaksi KELUAR dibatasi sesuai stok yang tersedia (jika stok 0, diubah menjadi MASUK) agar stok tidak negatif.

Keterbatasan penggunaan:

- Pola acak tidak mewakili pola penjualan nyata UMKM, misalnya hari ramai atau musiman.
- Angka stok dan hasil analisis tidak boleh digunakan sebagai dasar keputusan operasional.
- Ambang status stok (Empty, Low, Safe) merupakan asumsi dan perlu dikonfirmasi dengan pihak UMKM.
- Model atau analisis lanjutan yang memakai data ini hanya untuk pengembangan dan pengujian.

Dataset simulasi transaksi produk menggunakan periode 1–30 September 2026 dengan 300 transaksi buatan. Dataset produk jadi terdiri dari 29 produk, sedangkan dataset bahan baku terdiri dari 18 data bahan baku.

Perhitungan stok bahan baku menggunakan asumsi dan pemetaan kebutuhan bahan baku (BOM) sintetis. Oleh karena itu, hasilnya tidak dapat dianggap sebagai catatan penggunaan bahan baku aktual UMKM.

Seluruh angka stok, transaksi, ambang minimum, dan pemetaan BOM yang dibuat secara sintetis merupakan asumsi pengembangan. Data tersebut tidak merepresentasikan kondisi operasional atau penjualan aktual UMKM ROKKUS.

## 7. Tahapan Pengerjaan

1. Penyusunan master data produk.
2. Penyusunan dataset bahan baku.
3. Pembuatan dataset sintetis stok awal dan transaksi.
4. Data understanding dan pemeriksaan kualitas data.
5. Data preprocessing dan perhitungan stok.
6. Exploratory Data Analysis (EDA).
7. Klasifikasi status stok dengan pendekatan rule-based.
8. Evaluasi hasil klasifikasi.
9. Pembuatan visualisasi dan ringkasan dashboard.
10. Pengujian fungsional dataset.

## 8. Aturan Klasifikasi Simulasi

Klasifikasi status stok produk jadi menggunakan aturan berikut:

| Status | Aturan |
|---|---|
| Empty | Stok akhir sama dengan 0 |
| Low | Stok akhir 1 sampai 5 |
| Safe | Stok akhir lebih dari 5 |

Batas 5 unit merupakan asumsi untuk simulasi, bukan batas minimum resmi dari UMKM. Aturan perlu dikonfirmasi dengan pihak UMKM sebelum digunakan sebagai aturan operasional.

Klasifikasi saat ini berbasis aturan (rule-based), bukan model machine learning atau prediksi permintaan.

## 8A. Dua Skema Status Stok Produk Jadi

Project ini memakai dua skema status untuk produk jadi dengan tujuan berbeda. Keduanya dihitung dari stok akhir yang sama (total 332 unit).

| Skema | File | Aturan | Hasil |
|---|---|---|---|
| Batas tetap (utama, untuk integrasi aplikasi) | `dataset_stok_rokkus_final.csv`, `hasil_klasifikasi_stok_rokkus.csv`, `dashboard_summary_rokkus.csv` | Empty = 0, Low = 1-5, Safe > 5 | Safe 16, Low 8, Empty 5 |
| Batas per produk (`min_stock`) | `dataset_produk_jadi_final.csv`, notebook `ROKKUS_Data_Science.ipynb` | Habis = 0, Menipis <= min_stock, Aman > min_stock | Aman 20, Menipis 4, Habis 5 |

Pemetaan antar skema:

| Batas tetap | Batas per produk | Keterangan |
|---|---|---|
| Empty (5) | Habis (5) | Sama |
| Safe (16) | Aman (16) | Sama |
| Low (8) | Menipis (4) + Aman (4) | Selisih 4 produk (PR009, PR018, PR023, AD002) yang stok akhirnya 4-5 unit, di bawah batas tetap 5 tetapi masih di atas `min_stock` produknya |

Untuk integrasi dengan tim Full-stack dan Gen AI, gunakan skema batas tetap (Safe/Low/Empty). Skema `min_stock` dipakai untuk EDA dan simulasi batas minimum per produk. Kedua batas merupakan asumsi dan perlu dikonfirmasi dengan pihak UMKM.

## Kesepakatan Data dengan Tim Gen AI

Hasil diskusi dengan tim Gen AI mengenai kebutuhan data:

| Dataset | Kebutuhan tim Gen AI | Kolom yang dipakai |
|---|---|---|
| `dataset_stok_rokkus_final.csv` (29 produk) | Masih dipakai untuk ringkasan kondisi stok dan informasi produk pada chatbot/RAG | Seluruh kolom |
| `data/raw/transaksi_stok.csv` (300 baris) | Dibutuhkan sebagai konteks analisis stok | Tanggal transaksi (`tanggal`), ID produk (`product_id`), dan jumlah terjual (`jumlah` pada baris `jenis_transaksi` = KELUAR). Nama produk tersedia pada `dataset_stok_rokkus_final.csv` melalui `product_id`. |
| `dataset_bahan_baku_final.csv` (18 bahan baku) | Belum menjadi kebutuhan utama saat ini | - |
| Kolom tambahan | Belum diperlukan. Tim Gen AI akan memeriksa data dictionary terlebih dahulu | - |
| Pembagian data training dan testing | Disesuaikan dengan model yang dilatih tim Gen AI | Menunggu keputusan model |

Catatan: dataset yang dipakai merupakan data sintetis (lihat bagian 6), dan perubahan kebutuhan dari tim Gen AI akan dicatat pada bagian ini.

## Panduan Penggunaan Data untuk Tim Lain

| File | Untuk | Isi | Cara menggunakan |
|------|-------|-----|------------------|
| `data/processed/dataset_stok_rokkus_final.csv` | Full-stack | Stok 29 produk beserta `status_stok` (Safe/Low/Empty) | Tampilkan di dasbor dan halaman stok. Gunakan kolom `status_stok` untuk peringatan stok. |
| `outputs/dashboard_summary_rokkus.csv` | Full-stack | Ringkasan angka untuk kartu indikator | Baca satu baris untuk kartu `total_produk`, `total_stok`, `total_stok_masuk`, `total_stok_keluar`, `produk_safe`, `produk_low`, dan `produk_empty`. |
| `data/raw/transaksi_stok.csv` | Gen AI | 300 transaksi MASUK/KELUAR per produk | Dasar analisis pola pergerakan stok. Kolom `jenis_transaksi` bernilai MASUK atau KELUAR. |
| `data/processed/dataset_produk_jadi_final.csv` | Gen AI | Produk jadi beserta `min_stock` dan `stock_status` | Dasar rekomendasi restock berdasarkan batas minimum per produk. |
| `data/processed/dataset_bahan_baku_final.csv` | Gen AI, Full-stack | 18 bahan baku beserta status stoknya | Pemantauan bahan baku yang menipis. |
| `data/dictionary/*.csv` | Semua tim | Penjelasan setiap kolom | Rujukan arti kolom sebelum memakai data. |

**Penting:**

- Semua data adalah **dataset sintetis**, bukan stok aktual UMKM.
- Ada dua skema status. Untuk integrasi aplikasi, gunakan **Safe/Low/Empty** (batas tetap 5). Penjelasan lengkap ada pada bagian 8A.
- Status **bahan baku** hanya tersedia dalam skema **Aman/Menipis/Habis** berbasis `min_stock` pada `dataset_bahan_baku_final.csv` (saat ini Aman 14 dan Menipis 4), bukan Safe/Low/Empty.
- **Dataset bahan baku menggunakan asumsi sintetis.** Stok awal dan stok masuk merupakan asumsi, sedangkan stok keluar dihitung dari transaksi produk KELUAR dikalikan pemetaan kebutuhan bahan baku (BOM) sintetis buatan tim. Data ini bukan resep atau catatan aktual dari pemilik UMKM, sehingga hanya cocok untuk pengembangan dan pengujian.
- Format file: CSV, pemisah koma, encoding UTF-8.

## 9. Ringkasan Hasil Dataset Sintetis

Berdasarkan hasil pengolahan dan validasi dataset sintetis produk jadi:

- Jumlah produk: 29
- Jumlah transaksi: 300
- Total stok awal: 608
- Total stok masuk: 620
- Total stok keluar: 896
- Total stok akhir: 332
- Status Safe: 16 produk
- Status Low: 8 produk
- Status Empty: 5 produk
- Jumlah kejadian stok negatif selama simulasi transaksi: 0

Rumus perhitungan:

`stok_akhir = stok_awal + total_masuk - total_keluar`

Perhitungan total:

`608 + 620 - 896 = 332`

Hasil ini hanya menggambarkan dataset sintetis dan tidak merepresentasikan kondisi persediaan aktual UMKM ROKKUS.

## 10. Pengujian Fungsional

Pengujian fungsional dilakukan untuk memastikan proses pengolahan dataset berjalan sesuai dengan aturan yang telah ditentukan.

Pengujian Data Preparation mencakup lima pemeriksaan:

1. Memastikan dataset tidak kosong.
2. Memastikan tidak terdapat stok akhir negatif.
3. Memastikan perhitungan stok akhir sesuai dengan rumus stok.
4. Memastikan seluruh produk memiliki klasifikasi status stok.
5. Memastikan hasil klasifikasi sesuai dengan aturan yang ditentukan.

Berdasarkan hasil pengujian terakhir pada Data Preparation, diperoleh:

- PASS: 5
- FAIL: 0

Pengujian Data Science dilakukan secara terpisah menggunakan pemeriksaan dataset dan hasil analisis. Berdasarkan hasil pengujian terakhir yang dijalankan:

- PASS: 12
- FAIL: 0

Pengujian perlu dijalankan kembali apabila dataset, proses preprocessing, atau aturan klasifikasi mengalami perubahan.

## 11. Output

Folder `outputs/` digunakan untuk menyimpan hasil pengolahan, visualisasi, pengujian, dan kebutuhan integrasi.

### Ringkasan Dashboard

- `outputs/dashboard_summary_rokkus.csv`: ringkasan jumlah produk, stok akhir, stok masuk, stok keluar, dan distribusi status stok.

### Visualisasi

- `outputs/visualisasi/grafik_stok_per_kategori.png`: visualisasi total stok akhir berdasarkan kategori.
- `outputs/visualisasi/grafik_stok_masuk_keluar.png`: visualisasi perbandingan stok masuk dan stok keluar berdasarkan kategori.
- `outputs/visualisasi/grafik_distribusi_status.png`: visualisasi distribusi status stok produk.
- `outputs/visualisasi/eda_perbandingan_stok_produk.png`: visualisasi perbandingan stok produk.
- `outputs/visualisasi/eda_status_bahan_baku.png`: visualisasi status stok bahan baku.
- `outputs/visualisasi/eda_status_produk_jadi.png`: visualisasi status stok produk jadi.
- `outputs/visualisasi/eda_stok_akhir_bahan_baku.png`: visualisasi stok akhir bahan baku.
- `outputs/visualisasi/eda_stok_produk_per_kategori.png`: visualisasi stok produk berdasarkan kategori.

### Pengujian

- `outputs/pengujian/hasil_pengujian_fungsional.csv`: hasil pengujian fungsional Data Preparation.
- `outputs/pengujian/hasil_pengujian_dataset_final.csv`: hasil pengujian dataset Data Science.

### Integrasi

Folder `outputs/integrasi/` menyimpan dokumentasi kesiapan integrasi, hasil analisis stok bahan baku aktual, dan README pendukung integrasi.

Seluruh output analisis dataset sintetis disiapkan sebagai bahan pendukung pengembangan serta diskusi integrasi dengan tim Full-stack dan Gen AI. Hasil analisis stok bahan baku aktual disimpan terpisah pada folder integrasi.