# Data ROKKUS

Folder `data/` dibagi menjadi dua bagian utama:

```text
data/
├── README.md
├── final/
│   ├── master_bahan_baku.csv
│   ├── analisis_stok_bahan_baku.csv
│   ├── hasil_analisis_stok.json
│   └── data_dictionary.csv
└── data-science/
    ├── data/
    ├── notebooks/
    ├── outputs/
    ├── revisi-data-bahan-baku/
    └── rokkus-dashboard/
```

## `final/`

Berisi empat artefak final untuk kebutuhan integrasi:
- `master_bahan_baku.csv`: master lima bahan baku yang telah dikonfirmasi.
- `analisis_stok_bahan_baku.csv`: hasil analisis stok berdasarkan catatan operasional yang tersedia.
- `hasil_analisis_stok.json`: hasil analisis terstruktur untuk konsumsi backend/integrasi.
- `data_dictionary.csv`: kamus data lengkap untuk menjelaskan file, kolom, dan definisinya.

File final merupakan paket keluaran yang dipublikasikan. Bahan kerja dan bukti audit tetap disimpan pada `data-science/revisi-data-bahan-baku/`.

## `data-science/`

Berisi dataset sintetis untuk Data Science, notebook, output preprocessing/analisis, revisi bahan baku, dan dashboard. Folder `data-preprocessing/` lama sudah dihapus; notebook serta output preprocessing sekarang berada di dalam `data-science/`.
