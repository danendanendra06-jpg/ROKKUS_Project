# Changelog perbaikan setelah audit Claude
- Memperbaiki 11 baris produk jadi/olahan agar berstatus ARSIP_TIDAK_RELEVAN dan tidak lagi dihitung sebagai kandidat selai.
- Jumlah kandidat selai dihitung ulang menjadi 172 (183 sebelumnya termasuk 11 arsip).
- Menormalisasi barcode dan nomor kelompok menjadi teks tanpa akhiran .0.
- Mengembalikan nama item mentah `Butter` pada transaksi keluar.
- Menambahkan snapshot Roti dengan jumlah kosong karena laporan tidak menyebut jumlah.
- Menambahkan kolom pemetaan/status pada snapshot dan pembelian.
- Membuat ledger tunggal aktual dengan 14 event: 5 barang keluar, 3 pembelian tambahan, 6 snapshot.
- Menambahkan periode pada template rekap bulanan dan kolom numerik cadangan 2 pcs.
- Menambahkan enam skenario uji yang secara eksplisit berlabel SIMULASI.
- Menyusun data dictionary untuk seluruh kolom CSV dalam paket dan validasi lebih rinci.
- Menjelaskan batas penggunaan dataset publik dan batas data aktual satu hari.

## Finalisasi 9 Desember 2026
- Normalisasi format barcode pada file arsip kandidat.
- Menghapus template transaksi dan rekap versi lama; menyisakan masing-masing satu template aktif.
- Mengosongkan kolom numerik stok minimum karena keterangan UMKM hanya menyebut sekitar 15 pcs; nilai disimpan sebagai catatan indikatif.
- Membangun ulang data dictionary dari CSV data/template yang dipertahankan, tanpa entri self-reference.
- Menambahkan pemeriksaan final pada file validasi.
