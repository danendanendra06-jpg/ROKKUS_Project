const pool = require('../src/config/db');

const initialItems = [
  // 1. Stok Utama Roti
  { nama_barang: 'Stok Roti Hijau Pandan', kategori: 'bahan_utama', satuan: 'pcs', stok_awal: 45, stok_terkini: 45, batas_minimum: 20 },

  // 2. Menu Roti Manis
  { nama_barang: 'Coklat Keju', kategori: 'Roti Manis', satuan: 'pcs', stok_awal: 0, stok_terkini: 0, batas_minimum: 0 },
  { nama_barang: 'Coklat Crunchy', kategori: 'Roti Manis', satuan: 'pcs', stok_awal: 0, stok_terkini: 0, batas_minimum: 0 },
  { nama_barang: 'Coklat Kacang', kategori: 'Roti Manis', satuan: 'pcs', stok_awal: 0, stok_terkini: 0, batas_minimum: 0 },
  { nama_barang: 'Lotus Biscoff', kategori: 'Roti Manis', satuan: 'pcs', stok_awal: 0, stok_terkini: 0, batas_minimum: 0 },
  { nama_barang: 'Nutella', kategori: 'Roti Manis', satuan: 'pcs', stok_awal: 0, stok_terkini: 0, batas_minimum: 0 },
  { nama_barang: 'Tiramisu', kategori: 'Roti Manis', satuan: 'pcs', stok_awal: 0, stok_terkini: 0, batas_minimum: 0 },

  // 3. Menu Roti Asin
  { nama_barang: 'Smoke Beef Keju', kategori: 'Roti Asin', satuan: 'pcs', stok_awal: 0, stok_terkini: 0, batas_minimum: 0 },
  { nama_barang: 'Sosis Mayo', kategori: 'Roti Asin', satuan: 'pcs', stok_awal: 0, stok_terkini: 0, batas_minimum: 0 },
  { nama_barang: 'Abon Sapi', kategori: 'Roti Asin', satuan: 'pcs', stok_awal: 0, stok_terkini: 0, batas_minimum: 0 },

  // 4. Stok Topping (Bahan Baku)
  { nama_barang: 'Selai Coklat / Coklat Crunchy', kategori: 'topping', satuan: 'gram', stok_awal: 364, stok_terkini: 364, batas_minimum: 182 },
  { nama_barang: 'Keju Cheddar Parut', kategori: 'topping', satuan: 'kg', stok_awal: 4, stok_terkini: 2, batas_minimum: 2 },
  { nama_barang: 'Selai Nutella', kategori: 'topping', satuan: 'toples', stok_awal: 3, stok_terkini: 0, batas_minimum: 1 },
  { nama_barang: 'Selai Lotus Biscoff', kategori: 'topping', satuan: 'toples', stok_awal: 3, stok_terkini: 3, batas_minimum: 1 },
];

const seedItems = async () => {
  try {
    await pool.query("ALTER TABLE items ADD COLUMN IF NOT EXISTS penanda VARCHAR(50) DEFAULT ''");
    await pool.query("DELETE FROM items WHERE kategori = 'Tambahan'");
    const existing = await pool.query('SELECT COUNT(*) FROM items');
    if (Number(existing.rows[0].count) > 0) {
      console.log('Tabel items sudah berisi data, seeding dilewati.');
      return;
    }

    for (const item of initialItems) {
      await pool.query(
        `INSERT INTO items (nama_barang, kategori, satuan, stok_awal, stok_terkini, batas_minimum)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [item.nama_barang, item.kategori, item.satuan, item.stok_awal, item.stok_terkini, item.batas_minimum]
      );
    }
    console.log('Data awal stok roti, menu, dan topping berhasil dimasukkan ke PostgreSQL!');
  } catch (error) {
    console.error('Gagal seeding items:', error);
  } finally {
    await pool.end();
  }
};

seedItems();