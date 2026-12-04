const fs = require('fs');
const path = require('path');
const pool = require('../src/config/db');

function loadFrontendSeed() {
  const dateFilePath = path.resolve(__dirname, '../../frontend/src/utils/date.js');
  const seedFilePath = path.resolve(__dirname, '../../frontend/src/mocks/seed.js');

  let dateCode = '';
  if (fs.existsSync(dateFilePath)) {
    dateCode = fs
      .readFileSync(dateFilePath, 'utf8')
      .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?/gm, '')
      .replace(/\bexport\s+(const|let|var|function)\s+/g, '$1 ')
      .replace(/export\s+default\s+/g, '')
      .replace(/export\s*\{[^}]*\};?/g, '');
  }

  const rawSeedCode = fs.readFileSync(seedFilePath, 'utf8');
  const seedCode = rawSeedCode
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?/gm, '')
    .replace(/\bexport\s+(const|let|var|function)\s+/g, '$1 ')
    .replace(/export\s+default\s+/g, '')
    .replace(/export\s*\{[^}]*\};?/g, '');

  const evaluator = new Function(`
    ${dateCode}
    ${seedCode}
    return {
      initialBreadStock: typeof initialBreadStock !== 'undefined' ? initialBreadStock : null,
      initialMenuItems: typeof initialMenuItems !== 'undefined' ? initialMenuItems : [],
      initialToppings: typeof initialToppings !== 'undefined' ? initialToppings : [],
      initialTransactions: typeof initialTransactions !== 'undefined' ? initialTransactions : []
    };
  `);

  return evaluator();
}

const seedFromFrontend = async () => {
  const client = await pool.connect();

  try {
    const {
      initialBreadStock,
      initialMenuItems,
      initialToppings,
      initialTransactions,
    } = loadFrontendSeed();

    await client.query('BEGIN');

    // Pastikan kolom penanda tersedia
    await client.query(
      "ALTER TABLE items ADD COLUMN IF NOT EXISTS penanda VARCHAR(50) DEFAULT ''"
    );

    // Ambil ID akun pemilik yang sudah ada di tabel users
    const usersRes = await client.query(
      'SELECT id, nama, role FROM users ORDER BY id ASC'
    );
    const pemilikUser =
      usersRes.rows.find((u) => u.role === 'pemilik') ||
      usersRes.rows[0] ||
      null;
    const defaultUserId = pemilikUser ? pemilikUser.id : null;

    const shouldReset = process.argv.includes('--reset');
    if (shouldReset) {
      // Bersihkan data percobaan sebelumnya hanya jika --reset diberikan secara eksplisit (akun users tetap aman)
      await client.query('DELETE FROM stock_transactions');
      await client.query('DELETE FROM items');
    } else {
      const existingItems = await client.query('SELECT COUNT(*)::int AS total FROM items');
      if (existingItems.rows[0].total > 0) {
        console.log('Tabel items sudah berisi data; seeding dilewati (gunakan --reset untuk mengulang).');
        await client.query('ROLLBACK');
        return;
      }
    }

    // 1. Masukkan Stok Utama Roti Hijau Pandan
    const breadStock = Math.max(0, Math.round(Number(initialBreadStock?.stock ?? 45)));
    const breadInitial = Math.max(
      0,
      Math.round(Number(initialBreadStock?.initialStock ?? breadStock))
    );
    const breadMin = Math.max(0, Math.round(Number(initialBreadStock?.minThreshold ?? 20)));
    const breadName = initialBreadStock?.name || 'Stok Roti Hijau Pandan';

    const breadRes = await client.query(
      `INSERT INTO items (nama_barang, kategori, satuan, stok_awal, stok_terkini, batas_minimum)
       VALUES ($1, 'bahan_utama', 'pcs', $2, $3, $4)
       RETURNING id`,
      [breadName, breadInitial, breadStock, breadMin]
    );
    const breadItemId = breadRes.rows[0].id;

    // 2. Masukkan Seluruh Daftar Menu Gerai (Roti Manis & Roti Asin)
    const filteredMenus = initialMenuItems.filter(
      (menu) => menu.category !== 'Tambahan'
    );
    for (const menu of filteredMenus) {
      await client.query(
        `INSERT INTO items (nama_barang, kategori, satuan, stok_awal, stok_terkini, batas_minimum, penanda)
         VALUES ($1, $2, 'pcs', 0, 0, 0, $3)`,
        [menu.name, menu.category || 'Roti Manis', menu.tag || '']
      );
    }
    await client.query("DELETE FROM items WHERE kategori = 'Tambahan'");

    // 3. Masukkan Seluruh Stok Topping beserta Riwayat Pembeliannya
    let totalToppingPurchases = 0;
    for (const top of initialToppings) {
      const statusLower = (top.status || '').toLowerCase();
      const minThreshold = 2;
      let currentStock = 5;

      if (statusLower.includes('habis') && !statusLower.includes('hampir')) {
        currentStock = 0;
      } else if (statusLower.includes('hampir') || statusLower.includes('menipis')) {
        currentStock = minThreshold;
      }

      const normalizedUnit = ['gram', 'kg', 'pack', 'toples'].includes(
        String(top.unit || '').trim().toLowerCase()
      )
        ? String(top.unit).trim().toLowerCase()
        : 'pack';

      const topRes = await client.query(
        `INSERT INTO items (nama_barang, kategori, satuan, stok_awal, stok_terkini, batas_minimum)
         VALUES ($1, 'topping', $2, $3, $3, $4)
         RETURNING id`,
        [top.name, normalizedUnit, currentStock, minThreshold]
      );
      const toppingItemId = topRes.rows[0].id;

      if (Array.isArray(top.purchases)) {
        for (const p of top.purchases) {
          const qty = Math.max(1, Math.round(Number(p.qty || 1)));
          const createdAt = p.date
            ? `${p.date} 09:00:00`
            : new Date().toISOString();
          const catatan = `Pembelian topping ${p.qty} ${p.unit || top.unit || 'pcs'}`;

          await client.query(
            `INSERT INTO stock_transactions
              (item_id, user_id, tipe_transaksi, jumlah, stok_sebelum, stok_sesudah, catatan, created_at)
             VALUES ($1, $2, 'masuk', $3, 0, $4, $5, $6)`,
            [toppingItemId, defaultUserId, qty, currentStock, catatan, createdAt]
          );
          totalToppingPurchases++;
        }
      }
    }

    // 4. Masukkan Seluruh Riwayat Transaksi Roti (urut dari terlama ke terbaru)
    const orderedTrx = [...initialTransactions].reverse();
    for (const trx of orderedTrx) {
      const tipe = trx.type === 'masuk' ? 'masuk' : 'keluar';
      const jumlah = Math.max(1, Math.round(Number(trx.totalQty || 1)));
      const stokSesudah = Math.max(0, Math.round(Number(trx.stockAfter ?? breadStock)));
      const stokSebelum =
        tipe === 'masuk'
          ? Math.max(0, stokSesudah - jumlah)
          : stokSesudah + jumlah;

      const catatanParts = [trx.details];
      if (trx.cookingMethod && trx.cookingMethod !== '-') {
        catatanParts.push(`[${trx.cookingMethod}]`);
      }
      if (trx.note) {
        catatanParts.push(`- ${trx.note}`);
      }
      const catatan = catatanParts.filter(Boolean).join(' ');

      let createdAt = new Date().toISOString();
      if (trx.datetime) {
        createdAt = trx.datetime.length === 16 ? `${trx.datetime}:00` : trx.datetime;
      } else if (trx.date) {
        createdAt = `${trx.date} 12:00:00`;
      }

      await client.query(
        `INSERT INTO stock_transactions
          (item_id, user_id, tipe_transaksi, jumlah, stok_sebelum, stok_sesudah, catatan, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          breadItemId,
          defaultUserId,
          tipe,
          jumlah,
          stokSebelum,
          stokSesudah,
          catatan,
          createdAt,
        ]
      );
    }

    await client.query('COMMIT');

    console.log('Migrasi data dummy frontend ke PostgreSQL berhasil:');
    console.log(`- Stok utama           : ${breadName} (${breadStock} pcs)`);
    console.log(`- Varian menu gerai    : ${initialMenuItems.length} item`);
    console.log(`- Item stok topping    : ${initialToppings.length} item`);
    console.log(
      `- Riwayat transaksi    : ${orderedTrx.length} transaksi roti + ${totalToppingPurchases} pembelian topping`
    );
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Gagal memindahkan data dummy frontend ke database:', error);
  } finally {
    client.release();
    await pool.end();
  }
};

seedFromFrontend();