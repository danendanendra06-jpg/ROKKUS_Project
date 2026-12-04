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

const TOPPING_BASE_UNITS = {
  'selai lotus biscoff': 'toples',
  'selai nutella': 'toples',
  'selai ovomaltine': 'toples',
  'selai kacang (peanut butter)': 'toples',
  sosis: 'pack',
  'smoked beef / daging sapi': 'pack',
  'keju slice': 'pack',
  'coklat silverqueen': 'pack',
  'saus mayones': 'pack',
  'telur ayam': 'kg',
  'keju cheddar parut': 'kg',
  'selai coklat / coklat crunchy': 'gram',
  'selai srikaya': 'gram',
  'selai strawberry': 'gram',
  'selai blueberry': 'gram',
  'selai tiramisu': 'gram',
  'selai greentea': 'gram',
};

const seedFromDataScience = async () => {
  const shouldReset = process.argv.includes('--reset');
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

    // Pastikan kolom penanda dan harga_beli tersedia, serta tipe stok mendukung desimal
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

    if (shouldReset) {
      // Pembersihan terkontrol hanya jika --reset diberikan secara eksplisit (users & ai_summaries tetap aman)
      await client.query('DELETE FROM stock_transactions');
      await client.query('DELETE FROM items');
      console.log('Mode --reset aktif: data stock_transactions dan items dibersihkan sebelum seeding.');
    }

    // Ambil item yang sudah ada untuk memastikan seeding idempoten
    const existingItemsRes = await client.query('SELECT id, nama_barang, kategori, satuan, stok_terkini FROM items');
    const existingByName = new Map(
      existingItemsRes.rows.map((r) => [String(r.nama_barang).trim().toLowerCase(), r])
    );

    // 1. Upsert/Insert Bahan Baku Utama (BB001) & Toppings (BB002..BB018)
    let breadItemId = null;
    let breadCurrentStock = 152;
    const toppingIds = [];
    let insertedItemsCount = 0;

    for (const row of bahanBakuRows) {
      const isBaseBread =
        row.material_id === 'BB001' ||
        row.category.toLowerCase().includes('base produk');
      const kategori = isBaseBread ? 'bahan_utama' : 'topping';
      const namaBarang = isBaseBread ? 'Stok Roti Hijau Pandan' : row.material_name;
      const stokAwal = Number(row.stok_awal || 0);
      const stokTerkini = Number(row.stok_akhir || 0);
      const batasMinimum = Number(row.min_stock || 0);
      const key = namaBarang.trim().toLowerCase();

      const existing = existingByName.get(key);
      let itemId;
      let currentStockVal = stokTerkini;
      const rawUnit = String(row.unit || '').trim().toLowerCase();
      let itemUnit = isBaseBread
        ? 'pcs'
        : TOPPING_BASE_UNITS[key] ||
          (['gram', 'kg', 'pack', 'toples'].includes(rawUnit) ? rawUnit : 'pack');

      if (existing) {
        itemId = existing.id;
        currentStockVal = Number(existing.stok_terkini ?? stokTerkini);
        itemUnit = existing.satuan || itemUnit;
      } else {
        const res = await client.query(
          `INSERT INTO items (nama_barang, kategori, satuan, stok_awal, stok_terkini, batas_minimum, penanda)
           VALUES ($1, $2, $3, $4, $5, $6, '')
           RETURNING id`,
          [namaBarang, kategori, itemUnit, stokAwal, stokTerkini, batasMinimum]
        );
        itemId = res.rows[0].id;
        insertedItemsCount++;
      }

      if (isBaseBread) {
        breadItemId = itemId;
        breadCurrentStock = currentStockVal;
      } else {
        toppingIds.push({
          id: itemId,
          name: namaBarang,
          unit: itemUnit,
          stokTerkini: currentStockVal,
        });
      }
    }

    // 2. Insert Varian Menu Gerai (Roti Manis & Roti Asin) jika belum ada
    const productMap = new Map();
    for (const row of produkJadiRows) {
      productMap.set(row.product_id, row.product_name);
      const key = String(row.product_name).trim().toLowerCase();
      if (!existingByName.has(key)) {
        await client.query(
          `INSERT INTO items (nama_barang, kategori, satuan, stok_awal, stok_terkini, batas_minimum, penanda)
           VALUES ($1, $2, 'pcs', 0, 0, 0, $3)`,
          [
            row.product_name,
            row.category || 'Roti Manis',
            MENU_TAGS[row.product_name] || '',
          ]
        );
        insertedItemsCount++;
      }
    }

    // 3. Insert Transaksi Stok hanya jika tabel stock_transactions masih kosong (atau --reset)
    const trxCountRes = await client.query('SELECT COUNT(*)::int AS total FROM stock_transactions');
    const hasExistingTransactions = trxCountRes.rows[0].total > 0;

    let insertedTrxCount = 0;
    let toppingTrxCount = 0;

    if (!hasExistingTransactions) {
      const validTrx = rawTrxRows
        .filter((t) => productMap.has(t.product_id))
        .map((t) => ({
          ...t,
          parsedDate: new Date(t.tanggal.replace(' ', 'T')),
        }))
        .filter((t) => !Number.isNaN(t.parsedDate.getTime()))
        .sort((a, b) => a.parsedDate - b.parsedDate);

      if (breadItemId && validTrx.length > 0) {
        const maxTime = validTrx[validTrx.length - 1].parsedDate.getTime();
        const offsetMs = Date.now() - maxTime;

        let runningStock = breadCurrentStock;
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

        await client.query('UPDATE items SET stok_terkini = $1 WHERE id = $2', [
          runningStock,
          breadItemId,
        ]);
      }

      // 4. Insert contoh riwayat pembelian topping dalam 7 hari terakhir dengan harga_beli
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
    } else {
      console.log(
        `Tabel stock_transactions sudah berisi ${trxCountRes.rows[0].total} baris; transaksi existing dipertahankan (gunakan --reset untuk mengulang).`
      );
    }

    await client.query('COMMIT');
    console.log('Seeding dari dataset Data Science selesai:');
    console.log(`- Item baru ditambahkan : ${insertedItemsCount}`);
    console.log(`- Transaksi ditambahkan : ${insertedTrxCount} transaksi roti + ${toppingTrxCount} pembelian topping`);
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
