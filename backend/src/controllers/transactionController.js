const pool = require('../config/db');
const { invalidateAiCache } = require('./dashboardController');
const { notifyStockTransition } = require('../services/whatsappAlertService');

const normalizeUnit = (unit) => {
  const u = String(unit || '').trim().toLowerCase();
  if (u === 'g' || u === 'gr' || u === 'gram') return 'gram';
  if (u === 'kg' || u === 'kilogram') return 'kg';
  return u;
};

const WEIGHT_UNITS = new Set(['gram', 'kg']);
const ALLOWED_WEIGHT_PURCHASE_UNITS = new Set(['gram', 'kg', 'pack', 'toples']);

// GET /api/v1/transactions
const getAllTransactions = async (req, res) => {
  try {
    const { item_id, tipe_transaksi } = req.query;
    const conditions = [];
    const values = [];

    if (item_id) {
      values.push(item_id);
      conditions.push(`t.item_id = $${values.length}`);
    }

    if (tipe_transaksi && ['masuk', 'keluar'].includes(tipe_transaksi)) {
      values.push(tipe_transaksi);
      conditions.push(`t.tipe_transaksi = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT 
        t.id,
        t.item_id,
        i.nama_barang,
        i.kategori,
        i.satuan,
        t.tipe_transaksi,
        t.jumlah,
        t.stok_sebelum,
        t.stok_sesudah,
        t.harga_beli,
        TO_CHAR(COALESCE(t.tanggal_transaksi, t.created_at::date), 'YYYY-MM-DD') AS tanggal_transaksi,
        t.catatan,
        u.nama AS dicatat_oleh,
        t.created_at
      FROM stock_transactions t
      JOIN items i ON t.item_id = i.id
      LEFT JOIN users u ON t.user_id = u.id
      ${whereClause}
      ORDER BY COALESCE(t.tanggal_transaksi, t.created_at::date) DESC, t.created_at DESC, t.id DESC
    `;

    const result = await pool.query(query, values);

    return res.status(200).json({
      status: 'success',
      message: 'Riwayat transaksi stok berhasil diambil',
      total: result.rowCount,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error getAllTransactions:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil riwayat transaksi stok',
    });
  }
};

// POST /api/v1/transactions
const createTransaction = async (req, res) => {
  const { item_id, tipe_transaksi, jumlah, harga_beli, satuan_beli, tanggal, catatan } = req.body;
  const userId = req.user.id;

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const itemResult = await client.query(
      'SELECT id, nama_barang, kategori, satuan, stok_terkini, batas_minimum FROM items WHERE id = $1 FOR UPDATE',
      [item_id]
    );

    if (itemResult.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        status: 'fail',
        message: 'Barang tidak ditemukan',
      });
    }

    const item = itemResult.rows[0];

    // Validasi satuan pembelian: item berat mendukung gram/kg/pack/toples (dikonversi ke satuan dasar);
    // item dasar kemasan (pack/toples) tidak boleh dicampur dengan satuan berbeda
    if (satuan_beli && String(satuan_beli).trim()) {
      const fromUnit = normalizeUnit(satuan_beli);
      const baseUnit = normalizeUnit(item.satuan);
      if (fromUnit !== baseUnit) {
        const isBaseWeight = WEIGHT_UNITS.has(baseUnit);
        const isAllowedForWeight = ALLOWED_WEIGHT_PURCHASE_UNITS.has(fromUnit);
        if (!isBaseWeight || !isAllowedForWeight) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            status: 'fail',
            message: `Satuan '${satuan_beli}' tidak dapat dikonversi otomatis ke '${item.satuan}'. Gunakan satuan yang sesuai dengan stok dasar item.`,
          });
        }
      }
    }

    const stokSebelum = Number(item.stok_terkini || 0);
    const jumlahNum = Number(jumlah);

    if (tipe_transaksi === 'keluar' && jumlahNum > stokSebelum) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        status: 'fail',
        message: `Stok "${item.nama_barang}" tidak mencukupi. Stok tersedia: ${stokSebelum} ${item.satuan}, diminta keluar: ${jumlahNum} ${item.satuan}.`,
      });
    }

    const stokSesudahRaw =
      tipe_transaksi === 'masuk' ? stokSebelum + jumlahNum : stokSebelum - jumlahNum;
    const stokSesudah = Math.round(stokSesudahRaw * 100) / 100;

    await client.query(
      'UPDATE items SET stok_terkini = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [stokSesudah, item_id]
    );

    const hasCustomDate = Boolean(tanggal && /^\d{4}-\d{2}-\d{2}$/.test(String(tanggal).trim()));

    const trxResult = hasCustomDate
      ? await client.query(
          `INSERT INTO stock_transactions 
            (item_id, user_id, tipe_transaksi, jumlah, stok_sebelum, stok_sesudah, harga_beli, tanggal_transaksi, catatan, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::date, $9, ($8::date + CURRENT_TIME)::timestamp)
           RETURNING *, TO_CHAR(tanggal_transaksi, 'YYYY-MM-DD') AS tanggal_transaksi`,
          [
            item_id,
            userId,
            tipe_transaksi,
            jumlahNum,
            stokSebelum,
            stokSesudah,
            harga_beli ?? null,
            String(tanggal).trim(),
            catatan,
          ]
        )
      : await client.query(
          `INSERT INTO stock_transactions 
            (item_id, user_id, tipe_transaksi, jumlah, stok_sebelum, stok_sesudah, harga_beli, tanggal_transaksi, catatan)
           VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_DATE, $8)
           RETURNING *, TO_CHAR(tanggal_transaksi, 'YYYY-MM-DD') AS tanggal_transaksi`,
          [
            item_id,
            userId,
            tipe_transaksi,
            jumlahNum,
            stokSebelum,
            stokSesudah,
            harga_beli ?? null,
            catatan,
          ]
        );

    await client.query('COMMIT');
    invalidateAiCache();

    notifyStockTransition({
      itemId: item.id,
      namaBarang: item.nama_barang,
      satuan: item.satuan,
      prevStok: stokSebelum,
      newStok: stokSesudah,
      batasMinimum: item.batas_minimum,
    }).catch((err) => console.warn('[WhatsAppAlert] Gagal mengirim notifikasi transaksi:', err.message));

    return res.status(201).json({
      status: 'success',
      message: `Transaksi barang ${tipe_transaksi} berhasil dicatat dan stok diperbarui otomatis`,
      data: {
        transaksi: trxResult.rows[0],
        barang: {
          id: item.id,
          nama_barang: item.nama_barang,
          satuan: item.satuan,
          stok_terkini: stokSesudah,
        },
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error createTransaction:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memproses transaksi stok',
    });
  } finally {
    client.release();
  }
};

module.exports = { getAllTransactions, createTransaction };