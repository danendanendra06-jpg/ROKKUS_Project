# DOKUMENTASI PENGUJIAN FUNGSIONAL
## Aplikasi ROKKUS Stok – Outlet Mardani Raya

### 1. Informasi Pengujian

| Informasi | Keterangan |
|---|---|
| Nama Aplikasi | ROKKUS Stok – Outlet Mardani Raya |
| Jenis Pengujian | Pengujian Fungsional (Functional Testing) |
| Platform | Web |
| Teknologi Frontend | React + Vite |
| Lingkungan Pengujian | Localhost |
| Alamat Pengujian | http://localhost:5173 |
| Jenis Data | Data Mock (Dummy) |
| Tanggal Pengujian | 29 November 2026 |
| Penguji | Tim Data Science |

### 2. Tujuan Pengujian

Pengujian fungsional dilakukan untuk memastikan fitur-fitur pada aplikasi ROKKUS Stok berjalan sesuai dengan fungsi yang telah dirancang. Pengujian mencakup proses autentikasi pengguna, pengelolaan stok, pencatatan transaksi, riwayat transaksi, pemantauan stok topping, serta tampilan dashboard.

Pengujian juga dilakukan untuk mengetahui respons aplikasi ketika menerima input yang tidak sesuai dan ketika layanan AI mengalami gangguan.

### 3. Hasil Pengujian Fungsional

| No. | Skenario Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|
| 1 | Login sebagai Pengelola | Pengguna berhasil masuk ke halaman pengelola. | Berhasil masuk ke halaman Daftar Stok. | PASS |
| 2 | Login sebagai Pemilik | Pengguna berhasil masuk ke Dashboard Pemilik. | Dashboard Pemilik berhasil ditampilkan. | PASS |
| 3 | Mengubah stok awal dengan nilai negatif | Sistem menolak nilai stok negatif. | Input -5 ditolak oleh validasi. | PASS |
| 4 | Mengubah stok awal dengan nilai 0 | Sistem menerima nilai stok 0. | Nilai 0 berhasil diterima. | PASS |
| 5 | Mencatat transaksi barang masuk | Stok bertambah sesuai jumlah barang masuk. | Stok berubah dari 45 menjadi 55 pcs setelah penambahan 10 pcs. | PASS |
| 6 | Mencatat transaksi barang keluar | Stok berkurang sesuai jumlah penjualan. | Stok berubah dari 55 menjadi 53 pcs setelah penjualan 2 pcs. | PASS |
| 7 | Validasi stok tidak mencukupi | Sistem menolak transaksi yang melebihi stok tersedia. | Permintaan 60 pcs ditolak ketika stok tersedia 53 pcs. | PASS |
| 8 | Mengakses Dashboard Pemilik | Dashboard menampilkan informasi stok dan penjualan. | Informasi stok, transaksi, grafik penjualan, dan ringkasan harian berhasil ditampilkan. | PASS |
| 9 | Mengakses menu Riwayat Transaksi sebagai Pemilik | Pemilik dapat melihat riwayat transaksi. | Daftar riwayat transaksi berhasil ditampilkan. | PASS |
| 10 | Mengakses menu Stok Topping sebagai Pemilik | Pemilik dapat melihat informasi stok topping. | Daftar topping dan status persediaan berhasil ditampilkan. | PASS |
| 11 | Filter transaksi barang masuk | Sistem hanya menampilkan transaksi barang masuk. | Filter menampilkan 5 transaksi barang masuk. | PASS |
| 12 | Filter transaksi barang keluar | Sistem hanya menampilkan transaksi barang keluar. | Filter menampilkan 9 transaksi barang keluar. | PASS |
| 13 | Pencarian riwayat transaksi | Sistem menampilkan transaksi sesuai kata kunci. | Pencarian Coklat Crunchy menampilkan 4 transaksi. | PASS |
| 14 | Filter tanggal transaksi | Sistem menampilkan transaksi sesuai rentang tanggal. | Transaksi tanggal 29 November 2026 berhasil ditampilkan. | PASS |
| 15 | Pencarian topping | Sistem menampilkan topping sesuai kata kunci. | Pencarian Nutella menampilkan 1 topping. | PASS |
| 16 | Filter status topping Aman | Sistem menampilkan topping dengan status Aman. | Sebanyak 8 topping berhasil ditampilkan. | PASS |
| 17 | Filter status topping Hampir Habis | Sistem menampilkan topping dengan status Hampir Habis. | Sebanyak 4 topping berhasil ditampilkan. | PASS |
| 18 | Filter status topping Habis | Sistem menampilkan topping dengan status Habis. | Nutella berhasil ditampilkan dengan status Habis. | PASS |
| 19 | Pencarian riwayat pembelian topping | Sistem menampilkan riwayat berdasarkan nama topping. | Pencarian Nutella menampilkan 2 riwayat pembelian. | PASS |
| 20 | Pagination riwayat transaksi | Sistem dapat berpindah ke halaman berikutnya. | Berhasil berpindah ke halaman 2 dari 2. | PASS |
| 21 | Simulasi kegagalan layanan AI | Dashboard tetap berjalan ketika layanan AI tidak tersedia. | Pesan layanan AI tidak tersedia muncul, sedangkan informasi stok dan grafik tetap ditampilkan. | PASS |
| 22 | Logout pengguna | Pengguna diarahkan kembali ke halaman login. | Setelah logout, aplikasi kembali ke halaman login. | PASS |
| 23 | Proteksi halaman dashboard | Pengguna yang belum login tidak dapat mengakses dashboard. | Akses langsung ke halaman dashboard diarahkan kembali ke halaman login. | PASS |
| 24 | Pengujian tampilan responsif | Tampilan aplikasi tetap dapat digunakan pada ukuran jendela yang lebih kecil. | Tampilan tetap dapat digunakan setelah ukuran jendela browser diperkecil. | PASS |

### 4. Dokumentasi Bukti Pengujian

Bukti pengujian berupa tangkapan layar setiap skenario disimpan dalam folder dokumentasi proyek.

Dokumentasi tersebut digunakan untuk menunjukkan hasil aktual dari setiap pengujian yang telah dilakukan.

### 5. Catatan dan Batasan Pengujian

1. Pengujian dilakukan pada prototype frontend aplikasi ROKKUS Stok menggunakan data mock (dummy).
2. Data transaksi dan perubahan stok yang diuji merupakan data simulasi untuk kebutuhan pengujian.
3. Pengujian belum mencakup integrasi penuh dengan backend dan database operasional.
4. Pengujian layanan AI menggunakan parameter simulasi kegagalan `simulateAiFail=1`.
5. Status topping ditampilkan berdasarkan data simulasi dan informasi pembelian sebelumnya. Status topping belum diperbarui secara otomatis.

### 6. Kesimpulan

Berdasarkan pengujian fungsional yang telah dilakukan, fitur-fitur prototype aplikasi ROKKUS Stok berhasil menjalankan fungsi sesuai dengan skenario pengujian. Proses login, pencatatan transaksi, validasi stok, pencarian, filter, pagination, serta pemantauan stok topping dapat berjalan dengan baik.

Selain itu, aplikasi tetap dapat menampilkan informasi stok dan grafik penjualan ketika layanan AI mengalami gangguan. Proteksi halaman dashboard juga berhasil mengarahkan pengguna yang belum login kembali ke halaman login.

Dengan demikian, prototype frontend ROKKUS Stok telah memenuhi skenario pengujian fungsional yang dilakukan. Namun, pengujian integrasi backend dan database operasional masih perlu dilakukan secara terpisah.