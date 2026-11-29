# Data Preprocessing -- UMKM ROKKUS Mardani Raya

Folder ini berisi notebook dan hasil pengolahan data persediaan untuk
proyek Capstone UMKM ROKKUS Mardani Raya.

## Tujuan

Melakukan pemeriksaan kualitas data, pembersihan, penggabungan,
klasifikasi status stok, dan analisis persediaan produk sebagai
persiapan untuk tahapan pengembangan AI berikutnya.

## Dataset

Dataset yang digunakan merupakan **dataset sintetis**, bukan catatan
transaksi operasional aktual UMKM ROKKUS. Periode data yang
disimulasikan adalah 1--30 September 2026.

Terdapat tiga dataset sumber:

- Master produk: 29 baris, 4 kolom.
- Stok awal: 29 baris, 5 kolom.
- Transaksi stok: 300 baris, 5 kolom.

Cara pembuatan data sintetis (dibuat tim pada notebook `ROKKUS_Data_Preparation.ipynb` pada folder Data-Science, lalu ditanam di notebook ini):

- **Master produk:** 29 produk disusun berdasarkan daftar menu ROKKUS (kode produk, nama, kategori, dan harga).
- **Stok awal:** dibangkitkan secara acak dengan Python (`numpy`, seed 42), berupa bilangan bulat 10 sampai 30 unit per produk dengan tanggal acuan 2026-09-01.
- **Transaksi:** 300 transaksi dibangkitkan secara acak (seed 42), tersebar merata pada 1--30 September 2026. Produk dipilih acak, jenis transaksi MASUK (peluang 35%) dan KELUAR (peluang 65%), dengan jumlah 1 sampai 10 unit. Transaksi KELUAR dibatasi sesuai stok yang tersedia (jika stok 0, diubah menjadi MASUK) agar stok tidak negatif.

Keterbatasan penggunaan:

- Pola acak tidak mewakili pola penjualan nyata UMKM, misalnya hari ramai atau musiman.
- Angka stok dan hasil analisis tidak boleh digunakan sebagai dasar keputusan operasional.
- Ambang status stok (Empty, Low, Safe) merupakan asumsi dan perlu dikonfirmasi dengan pihak UMKM.
- Model atau analisis lanjutan yang memakai data ini hanya untuk pengembangan dan pengujian.

Data sumber ditanam langsung di dalam notebook menggunakan representasi
Base64, sehingga notebook tidak memerlukan proses `files.upload()` atau
pembacaan CSV input dari folder lokal.

## Struktur Folder

``` text
data-preprocessing/
├── README.md
├── notebooks/
│   └── ROKKUS_Data_Wrangling_Preprocessing.ipynb
├── data/
│   └── processed/
│       └── dataset_stok_rokkus_clean.csv
└── outputs/
    ├── analisis_stok_per_kategori.csv
    ├── hasil_data_quality.csv
    ├── produk_low_empty.csv
    ├── ringkasan_preprocessing.csv
    ├── ringkasan_status_stok.csv
    ├── transaksi_stok_negatif.csv
    └── validasi_stok_harian.csv
```

## Tahapan Pengolahan

1.  Import library dan pemuatan dataset.
2.  Pemeriksaan kualitas data (Data Quality).
3.  Data cleaning.
4.  Data wrangling dan perhitungan stok akhir, termasuk validasi hasil
    dan validasi stok berjalan per transaksi secara kronologis.
5.  Klasifikasi status stok.
6.  Analisis hasil dan temuan bisnis.
7.  Visualisasi hasil analisis.
8.  Penyimpanan dan validasi output.

## Definisi Status Stok

Klasifikasi yang digunakan dalam analisis ini merupakan asumsi untuk
dataset sintetis:

- **Empty:** stok akhir = 0.
- **Low:** stok akhir 1--5.
- **Safe:** stok akhir \> 5.

Batas tersebut bukan kebijakan resmi UMKM ROKKUS dan perlu dikonfirmasi
apabila akan digunakan pada data operasional.

## Pertanyaan Bisnis

Analisis pada folder ini dirancang untuk menjawab pertanyaan bisnis berikut:

| No | Pertanyaan Bisnis | Dijawab oleh | Hasil |
|----|-------------------|--------------|-------|
| 1 | Berapa total stok awal, stok masuk, stok keluar, dan stok akhir produk? | `dataset_stok_rokkus_clean.csv`, `ringkasan_preprocessing.csv` | 608, 620, 896, dan 332 unit |
| 2 | Produk mana yang stoknya Low atau Empty dan perlu segera diisi ulang? | `produk_low_empty.csv` | 13 produk (5 Empty dan 8 Low) |
| 3 | Bagaimana sebaran status stok (Safe, Low, Empty) dan kondisi tiap kategori produk? | `ringkasan_status_stok.csv`, `analisis_stok_per_kategori.csv` | Safe 16, Low 8, Empty 5 produk |
| 4 | Apakah ada transaksi yang membuat stok menjadi negatif (indikasi kesalahan pencatatan)? | `validasi_stok_harian.csv`, `transaksi_stok_negatif.csv` | Tidak ada (0 transaksi) |

## Ringkasan Hasil

Berdasarkan hasil pengolahan dataset sintetis:

- Total stok awal: 608 unit.
- Total stok masuk: 620 unit.
- Total stok keluar: 896 unit.
- Total stok akhir: 332 unit (608 + 620 − 896).
- Status Safe: 16 produk.
- Status Low: 8 produk.
- Status Empty: 5 produk.
- Pemeriksaan kualitas data: 22 pemeriksaan, seluruhnya Lolos.
- Transaksi yang menyebabkan stok negatif: 0.

## Cara Menjalankan

1.  Buka file notebook pada folder `notebooks/` menggunakan Google Colab
    atau Jupyter Notebook.
2.  Jalankan sel dari awal secara berurutan.
3.  Notebook memuat dataset sumber yang telah ditanam di dalam kode,
    sehingga tidak perlu mengunggah file CSV input secara manual.
4.  File CSV hasil pengolahan disimpan ke folder `data/processed/` dan
    `outputs/` pada lingkungan kerja notebook.

## Catatan

Hasil analisis hanya menggambarkan dataset sintetis untuk kebutuhan
pengembangan dan pengujian proyek. Hasil ini tidak boleh dianggap
sebagai kondisi stok aktual UMKM ROKKUS Mardani Raya tanpa verifikasi
menggunakan data operasional.

## Perbaikan validasi

- Laporan `hasil_data_quality.csv` dihitung langsung dari dataset yang
  dimuat, bukan menggunakan angka temuan yang ditulis manual. Laporan ini
  berisi 22 pemeriksaan, termasuk pemeriksaan transaksi yang menyebabkan
  stok negatif.
- Notebook memeriksa stok berjalan setelah setiap transaksi secara
  kronologis dan menyimpan audit ke `outputs/validasi_stok_harian.csv`
  (300 baris, sesuai jumlah transaksi).
- Transaksi yang menyebabkan stok negatif dicatat pada
  `outputs/transaksi_stok_negatif.csv`. File tersebut hanya berisi header
  (kosong), yang berarti tidak ada transaksi yang menyebabkan stok
  berjalan negatif pada dataset yang diperiksa.
- Seluruh data pada notebook ini merupakan dataset sintetis. Sebelum
  digunakan untuk pemodelan, tim tetap perlu menyepakati dataset final
  dan fitur/target model yang akan digunakan.

## Batas cakupan

Notebook ini mencakup data cleaning, data wrangling, analisis
persediaan, dan validasi data. Pelatihan serta perbandingan minimal dua
model machine learning merupakan tahapan terpisah yang perlu
diselesaikan sesuai pembagian tugas tim.