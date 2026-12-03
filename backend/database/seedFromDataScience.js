const fs = require('fs');
const path = require('path');
const pool = require('../src/config/db');

const parseCsvLine = (line) => {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
};

const readCsv = (filePath) => {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];
  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] !== undefined ? values[idx] : '';
    });
    return row;
  });
};

const MENU_TAGS = {
  'Lotus Biscoff': 'Baru',
  'Coklat Keju': 'Best Seller',
  'Nutella Keju': 'Best Seller',
  'Ovomaltine Keju': 'Best Seller',
  Srikaya: 'Best Seller',
  'Coklat Crunchy': 'Best Seller',
  'Telur Mayo': 'Best Seller',
  'Beef Mayo': 'Best Seller',
  'Telur Beef Sosis': 'Best Seller',
};

const seedFromDataScience = async () => {
  const client = await pool.connect();

  try {
    const dsRoot = path.resolve(__dirname, '../../data/data-science/data');
    const bahanBakuPath = path.join(dsRoot, 'processed/dataset_bahan_baku_final.csv');
    const produkJadiPath = path.join(dsRoot, 'processed/dataset_produk_jadi_final.csv');
    const transaksiPath = path.join(dsRoot, 'raw/transaksi_stok.csv');

    const bahanBakuRows = readCsv(bahanBakuPath);
    const produkJadiRows = readCsv(produkJadiPath).filter(
      (r) => r.category !== 'Tambahan'
    );
    const rawTrxRows = readCsv(transaksiPath);

    await client.query('BEGIN');

    // Pastikan kolom penanda dan harga_beli tersedia
    await client.query(
      "ALTER TABLE items ADD COLUMN IF NOT EXISTS penanda VARCHAR(50) DEFAULT ''"
    );
    await client.query(
      'ALTER TABLE stock_transactions ADD COLUMN IF NOT EXISTS harga_beli NUMERIC(12, 2) DEFAULT NULL'
    );

    const usersRes = await client.query('SELECT id, role FROM users ORDER BY id ASC');
    const pemilikUser =
      usersRes.rows.find((u) => u.role === 'pemilik') || usersRes.rows[0] || null;
    const defaultUserId = pemilikUser ? pemilikUser.id : null;

    await client.query(
      'TRUNCATE TABLE stock_transactions, items RESTART IDENTITY CASCADE'
    );

    // 1. Insert Bahan Baku Utama (BB001) & Toppings (BB002..BB018)
    let breadItemId = null;
    let breadCurrentStock = 152;
    const toppingIds = [];

    for (const row of bahanBakuRows) {
      const isBaseBread =
        row.material_id === 'BB001' ||
        row.category.toLowerCase().includes('base produk');
      const kategori = isBaseBread ? 'bahan_utama' : 'topping';
      const namaBarang = isBaseBread ? 'Stok Roti Hijau Pandan' : row.material_name;
      const stokAwal = Math.max(0, Math.round(Number(row.stok_awal || 0)));
      const stokTerkini = Math.max(0, Math.round(Number(row.stok_akhir || 0)));
      const batasMinimum = Math.max(0, Math.round(Number(row.min_stock || 0)));

      const res = await client.query(
        `INSERT INTO items (nama_barang, kategori, satuan, stok_awal, stok_terkini, batas_minimum, penanda)
         VALUES ($1, $2, $3, $4, $5, $6, '')
         RETURNING id`,
        [namaBarang, kategori, row.unit || 'pcs', stokAwal, stokTerkini, batasMinimum]
      );

      if (isBaseBread) {
        breadItemId = res.rows[0].id;
        breadCurrentStock = stokTerkini;
      } else {
        toppingIds.push({
          id: res.rows[0].id,
          name: namaBarang,
          unit: row.unit || 'gram',
          stokTerkini,
          totalMasuk: Math.max(1, Math.round(Number(row.total_masuk || 10))),
        });
      }
    }

    // 2. Insert Varian Menu Gerai (Roti Manis & Roti Asin)
    const productMap = new Map();
    for (const row of produkJadiRows) {
      productMap.set(row.product_id, row.product_name);
      await client.query(
        `INSERT INTO items (nama_barang, kategori, satuan, stok_awal, stok_terkini, batas_minimum, penanda)
         VALUES ($1, $2, 'pcs', 0, 0, 0, $3)`,
        [
          row.product_name,
          row.category || 'Roti Manis',
          MENU_TAGS[row.product_name] || '',
        ]
      );
    }

    // 3. Insert Transaksi Stok dari transaksi_stok.csv (geser tanggal agar mencakup 7 hari terakhir hingga hari ini)
    const validTrx = rawTrxRows
      .filter((t) => productMap.has(t.product_id))
      .map((t) => ({
        ...t,
        parsedDate: new Date(t.tanggal.replace(' ', 'T')),
      }))
      .filter((t) => !Number.isNaN(t.parsedDate.getTime()))
      .sort((a, b) => a.parsedDate - b.parsedDate);

    let insertedTrxCount = 0;
    if (breadItemId && validTrx.length > 0) {
      const maxTime = validTrx[validTrx.length - 1].parsedDate.getTime();
      const offsetMs = Date.now() - maxTime;

      let runningStock = breadCurrentStock;
      // Hitung stok awal simulasi sebelum replay agar akhir replay mendekati breadCurrentStock
      for (const t of validTrx) {
        const qty = Math.max(1, Math.round(Number(t.jumlah || 1)));
        const tipe = String(t.jenis_transaksi || '').toUpperCase() === 'MASUK' ? 'masuk' : 'keluar';
        runningStock = tipe === 'masuk' ? runningStock - qty : runningStock + qty;
      }
      runningStock = Math.max(50, runningStock);

      for (const t of validTrx) {
        const qty = Math.max(1, Math.round(Number(t.jumlah || 1)));
        const tipe = String(t.jenis_transaksi || '').toUpperCase() === 'MASUK' ? 'masuk' : 'keluar';
        const menuName = productMap.get(t.product_id) || 'Roti Pandan';
        const shiftedDate = new Date(t.parsedDate.getTime() + offsetMs);

        const stokSebelum = runningStock;
        const stokSesudah =
          tipe === 'masuk' ? stokSebelum + qty : Math.max(0, stokSebelum - qty);
        runningStock = stokSesudah;

        const catatan =
          tipe === 'masuk' ? `Pasokan Roti (${menuName})` : `${menuName} ${qty}`;

        await client.query(
          `INSERT INTO stock_transactions
            (item_id, user_id, tipe_transaksi, jumlah, stok_sebelum, stok_sesudah, catatan, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            breadItemId,
            defaultUserId,
            tipe,
            qty,
            stokSebelum,
            stokSesudah,
            catatan,
            shiftedDate.toISOString(),
          ]
        );
        insertedTrxCount++;
      }

      // Sinkronkan stok_terkini roti utama dengan saldo akhir replay
      await client.query('UPDATE items SET stok_terkini = $1 WHERE id = $2', [
        runningStock,
        breadItemId,
      ]);
    }

    // 4. Insert contoh riwayat pembelian topping dalam 7 hari terakhir dengan harga_beli
    let toppingTrxCount = 0;
    for (let i = 0; i < Math.min(5, toppingIds.length); i++) {
      const top = toppingIds[i];
      const daysAgo = i + 1;
      const trxDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
      const hargaBeli = 45000 + i * 15000;
      await client.query(
        `INSERT INTO stock_transactions
          (item_id, user_id, tipe_transaksi, jumlah, stok_sebelum, stok_sesudah, harga_beli, catatan, created_at)
         VALUES ($1, $2, 'masuk', $3, $4, $5, $6, $7, $8)`,
        [
          top.id,
          defaultUserId,
          10,
          Math.max(0, top.stokTerkini - 10),
          top.stokTerkini,
          hargaBeli,
          `Pembelian topping 10 ${top.unit}`,
          trxDate,
        ]
      );
      toppingTrxCount++;
    }

    await client.query('COMMIT');
    console.log('Seeding dari dataset Data Science berhasil:');
    console.log(`- Bahan baku & topping : ${bahanBakuRows.length} item`);
    console.log(`- Varian menu gerai    : ${produkJadiRows.length} item`);
    console.log(`- Riwayat transaksi    : ${insertedTrxCount} transaksi roti + ${toppingTrxCount} pembelian topping`);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Gagal seeding dari dataset Data Science:', error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
};

seedFromDataScience();
