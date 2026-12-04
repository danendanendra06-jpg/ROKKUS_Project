-- 1. Tabel Pengguna (Pemilik & Manajer)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('pemilik', 'manajer')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabel Barang & Stok (tetap selaras dengan tabel items sebelumnya)
CREATE TABLE IF NOT EXISTS items (
    id SERIAL PRIMARY KEY,
    nama_barang VARCHAR(100) NOT NULL,
    kategori VARCHAR(50) NOT NULL,
    satuan VARCHAR(20) NOT NULL,
    stok_awal NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (stok_awal >= 0),
    stok_terkini NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (stok_terkini >= 0),
    batas_minimum NUMERIC(12, 2) NOT NULL DEFAULT 10 CHECK (batas_minimum >= 0),
    penanda VARCHAR(50) DEFAULT '',
    status_manual VARCHAR(30) DEFAULT 'Aman',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Pastikan kolom penanda, status_manual, dan tipe desimal tersedia jika tabel items sudah dibuat sebelumnya
ALTER TABLE items ADD COLUMN IF NOT EXISTS penanda VARCHAR(50) DEFAULT '';
ALTER TABLE items ADD COLUMN IF NOT EXISTS status_manual VARCHAR(30) DEFAULT 'Aman';
ALTER TABLE items ALTER COLUMN stok_awal TYPE NUMERIC(12, 2) USING stok_awal::NUMERIC(12, 2);
ALTER TABLE items ALTER COLUMN stok_terkini TYPE NUMERIC(12, 2) USING stok_terkini::NUMERIC(12, 2);
ALTER TABLE items ALTER COLUMN batas_minimum TYPE NUMERIC(12, 2) USING batas_minimum::NUMERIC(12, 2);
-- 3. Tabel Riwayat Transaksi Stok Masuk & Keluar
CREATE TABLE IF NOT EXISTS stock_transactions (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    tipe_transaksi VARCHAR(10) NOT NULL CHECK (tipe_transaksi IN ('masuk', 'keluar')),
    jumlah NUMERIC(12, 2) NOT NULL CHECK (jumlah > 0),
    stok_sebelum NUMERIC(12, 2) NOT NULL,
    stok_sesudah NUMERIC(12, 2) NOT NULL,
    harga_beli NUMERIC(12, 2) DEFAULT NULL,
    tanggal_transaksi DATE DEFAULT CURRENT_DATE,
    catatan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Pastikan kolom harga_beli, tanggal_transaksi, dan tipe desimal tersedia jika tabel stock_transactions sudah dibuat sebelumnya
ALTER TABLE stock_transactions ADD COLUMN IF NOT EXISTS harga_beli NUMERIC(12, 2) DEFAULT NULL;
ALTER TABLE stock_transactions ADD COLUMN IF NOT EXISTS tanggal_transaksi DATE DEFAULT CURRENT_DATE;
UPDATE stock_transactions SET tanggal_transaksi = created_at::date WHERE tanggal_transaksi IS NULL;
ALTER TABLE stock_transactions ALTER COLUMN jumlah TYPE NUMERIC(12, 2) USING jumlah::NUMERIC(12, 2);
ALTER TABLE stock_transactions ALTER COLUMN stok_sebelum TYPE NUMERIC(12, 2) USING stok_sebelum::NUMERIC(12, 2);
ALTER TABLE stock_transactions ALTER COLUMN stok_sesudah TYPE NUMERIC(12, 2) USING stok_sesudah::NUMERIC(12, 2);
-- 4. Tabel Riwayat Ringkasan Harian dari Generative AI
CREATE TABLE IF NOT EXISTS ai_summaries (
    id SERIAL PRIMARY KEY,
    ringkasan TEXT NOT NULL,
    sumber VARCHAR(50) DEFAULT 'generative_ai',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);