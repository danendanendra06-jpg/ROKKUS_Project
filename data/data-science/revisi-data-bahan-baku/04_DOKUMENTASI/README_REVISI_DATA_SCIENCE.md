# Revisi Dataset Data Science ROKKUS — versi perbaikan audit
## Sumber operasional
Dikonfirmasi Arif Rizky pada 9 Desember 2026: lima bahan pasti adalah Roti, Selai, Bungkus roti, Butter/Margarine, Susu kental manis. Satuan per pcs. Belum ada aplikasi. Target pembelian bulanan sebesar 50-70 pcs berlaku untuk total gabungan lima bahan baku, bukan per bahan. Konfirmasi cakupan target dilakukan pada 9 Desember 2026. Barang keluar dicatat harian bersama laporan penjualan. Pembelian tambahan saat habis/mulai habis. Stok minimum disebut sekitar 15 pcs; disimpan sebagai keterangan indikatif (kolom angka dikosongkan) dan belum menjadi aturan otomatis. Rekap bulanan untuk rencana bulan berikutnya, dengan tambahan 2 pcs per barang. Takaran resep tidak tetap.
## Cakupan item
Item lain dalam laporan 7 Desember (Beef, Sosis, Telur ayam, SQ, Keju slice, Cokelat, Keju, Paper, Susu, Saos, Gas) tetap disimpan sebagai catatan operasional. Tidak otomatis dipetakan atau dihapus dari master lima bahan; kelengkapan daftar lima bahan belum dapat dipastikan.
## Referensi publik
Master 346 baris dipertahankan. Kandidat kategori selai/spread = 172 setelah 11 baris produk jadi/olahan dikeluarkan ke arsip. Referensi publik hanya lookup produk/merek/kategori kandidat selai; bukan stok, transaksi, ukuran kemasan, harga pembelian, atau bukti dipakai UMKM. Empat bahan lain belum punya kandidat publik yang dapat dipastikan.
## Data aktual 7 Desember 2026
Keluar: Cokelat 3 pcs, Keju 2 pcs, Paper (jumlah kosong), Susu (jumlah kosong), Butter 2 pcs. Pembelian tambahan: Saos Rp15.000, Gas Rp20.000, Beef Rp38.000; kuantitas tidak tercatat. Snapshot: Roti (jumlah kosong), Beef 7 dari 10, Sosis 16 dari 20, Telur ayam 2 dari 5, SQ 0 dari 0, Keju slice 0 dari 0. Angka pertama stok tersisa, kedua stok awal/pembanding. Penjualan: roti dibawa 102, terjual 102, cash Rp500.000, transfer Rp700.000, rata-rata Rp12.480 (definisi belum dikonfirmasi).
## Analisis
Stok akhir = stok awal + jumlah masuk - jumlah keluar. Hitung hanya jika semua komponen tersedia. Stok minimum sekitar 15 pcs adalah indikatif; batas otomatis dan penerapan per bahan belum dikonfirmasi. Buffer rencana bulan berikutnya 2 pcs per barang, bukan stok fisik. Satu laporan harian tidak cukup untuk pola bulanan.
## Simulasi
Folder `05_SIMULASI_UJI` berisi enam skenario berlabel SIMULASI; angka ilustratif untuk uji logika, bukan data aktual.
## Git dan dashboard
Paket ditujukan untuk branch `feature/data-science`; status branch/push harus diperiksa di Git lokal. Jangan merge dashboard karena iframe dan koneksi analitik ke database belum selesai menurut feedback Danen.

## Template yang digunakan
- Template transaksi tunggal: `03_TEMPLATE_DAN_SIMULASI/02_template_transaksi_stok_bahan_baku.csv` (skema ledger 13 kolom).
- Template rekap bulanan tunggal: `03_TEMPLATE_DAN_SIMULASI/03_template_rekap_stok_bulanan.csv` (memuat periode bulan dan status bahwa stok minimum sekitar 15 pcs masih indikatif).
- Template versi lama yang duplikat dihapus agar tidak membingungkan.
