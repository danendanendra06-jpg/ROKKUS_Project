import { USE_MOCK, apiRequest } from './apiClient';
import { mockStore } from './mockStore';
import { getTodayDateString } from '../utils/date';

const deriveStatus = (stok, min) => {
  if (stok <= 0) return 'Habis';
  if (stok <= min) return 'Menipis';
  return 'Aman';
};

const normalizeUnit = (unit) => {
  const u = String(unit || '').trim().toLowerCase();
  if (u === 'g' || u === 'gr' || u === 'gram') return 'gram';
  if (u === 'kg' || u === 'kilogram') return 'kg';
  if (u === 'pack' || u === 'toples') return u;
  return u;
};

export const isWeightUnit = (unit) => {
  const norm = normalizeUnit(unit);
  return norm === 'kg' || norm === 'gram';
};

export const convertUnit = (qty, fromUnit, toUnit) => {
  const num = Number(qty);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error('Jumlah pembelian harus lebih dari 0');
  }

  const from = normalizeUnit(fromUnit);
  const to = normalizeUnit(toUnit);

  // Konversi otomatis hanya jika keduanya satuan berat berbeda (kg <-> gram)
  if (from === 'gram' && to === 'kg') {
    return Math.round((num / 1000) * 10000) / 10000;
  }
  if (from === 'kg' && to === 'gram') {
    return Math.round(num * 1000 * 100) / 100;
  }

  // Satuan sama atau satuan kemasan (pack/toples): kirim apa adanya tanpa perkalian
  return Math.round(num * 10000) / 10000;
};

const parsePurchaseNote = (catatan, fallbackQty, fallbackUnit) => {
  const match = String(catatan || '').match(
    /Pembelian topping\s+([\d.]+)\s+([a-zA-Z]+)/i
  );
  if (match) {
    return {
      qty: Number(match[1]),
      unit: match[2],
    };
  }
  return {
    qty: fallbackQty,
    unit: fallbackUnit,
  };
};

export const toppingService = {
  async getToppings() {
    if (USE_MOCK) return mockStore.getToppings();

    const [stocksRes, trxRes] = await Promise.all([
      apiRequest('/stocks'),
      apiRequest('/transactions?tipe_transaksi=masuk'),
    ]);

    const toppings = (stocksRes?.data || []).filter(
      (i) => (i.kategori || '').toLowerCase() === 'topping'
    );
    const masukTrx = trxRes?.data || [];

    return toppings.map((t) => ({
      id: String(t.id),
      name: t.nama_barang,
      unit: t.satuan,
      status: deriveStatus(Number(t.stok_terkini), Number(t.batas_minimum)),
      stock: Number(t.stok_terkini ?? 0),
      minThreshold: Number(t.batas_minimum ?? 0),
      purchases: masukTrx
        .filter((trx) => trx.item_id === t.id)
        .map((trx) => {
          const parsed = parsePurchaseNote(trx.catatan, trx.jumlah, t.satuan);
          return {
            id: trx.id,
            date: (trx.created_at || '').slice(0, 10),
            qty: Number(parsed.qty ?? 0),
            unit: parsed.unit,
            hargaBeli:
              trx.harga_beli !== null && trx.harga_beli !== undefined
                ? Number(trx.harga_beli)
                : null,
            recordedBy: trx.dicatat_oleh || 'Pemilik ROKKUS',
          };
        }),
    }));
  },

  async updateToppingStatus(id, status) {
    if (USE_MOCK) return mockStore.updateToppingStatus(id, status);

    const detail = await apiRequest(`/stocks/${id}`);
    const min = Number(detail?.data?.batas_minimum || 2);
    const normalized = (status || '').toLowerCase();

    let stok_terkini = Math.max(min * 3, 10);
    if (normalized.includes('habis') && !normalized.includes('hampir')) {
      stok_terkini = 0;
    } else if (normalized.includes('menipis') || normalized.includes('hampir')) {
      stok_terkini = min;
    }

    await apiRequest(`/stocks/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ stok_terkini }),
    });

    return { id: String(id), status };
  },

  async createToppingPurchase({
    toppingId,
    date,
    qty,
    unit,
    hargaBeli,
    recordedBy,
  }) {
    if (USE_MOCK)
      return mockStore.createToppingPurchase({
        toppingId,
        date,
        qty,
        unit,
        hargaBeli,
        recordedBy,
      });

    const parsedHarga =
      hargaBeli !== undefined && hargaBeli !== null && hargaBeli !== ''
        ? Number(hargaBeli)
        : null;

    // Ambil satuan dasar item dari database untuk konversi kg <-> gram jika diperlukan
    const detail = await apiRequest(`/stocks/${toppingId}`);
    const baseUnit = detail?.data?.satuan || unit || 'pack';
    const purchaseUnit = unit || baseUnit;
    const jumlahToSave = convertUnit(qty, purchaseUnit, baseUnit);

    const res = await apiRequest('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        item_id: Number(toppingId),
        tipe_transaksi: 'masuk',
        jumlah: jumlahToSave,
        harga_beli: parsedHarga,
        catatan: `Pembelian topping ${qty} ${purchaseUnit} (${date || getTodayDateString()})`,
      }),
    });

    return { success: true, purchase: res.data?.transaksi };
  },

  async getToppingPurchases() {
    if (USE_MOCK) return mockStore.getAllToppingPurchases();

    const [stocksRes, trxRes] = await Promise.all([
      apiRequest('/stocks'),
      apiRequest('/transactions?tipe_transaksi=masuk'),
    ]);

    const toppingIds = new Set(
      (stocksRes?.data || [])
        .filter((i) => (i.kategori || '').toLowerCase() === 'topping')
        .map((i) => i.id)
    );

    return (trxRes?.data || [])
      .filter((t) => toppingIds.has(t.item_id))
      .map((t) => {
        const parsed = parsePurchaseNote(t.catatan, t.jumlah, t.satuan);
        return {
          id: t.id,
          toppingId: String(t.item_id),
          toppingName: t.nama_barang,
          date: (t.created_at || '').slice(0, 10),
          qty: Number(parsed.qty ?? 0),
          unit: parsed.unit,
          hargaBeli:
            t.harga_beli !== null && t.harga_beli !== undefined
              ? Number(t.harga_beli)
              : null,
          recordedBy: t.dicatat_oleh || 'Pemilik ROKKUS',
        };
      });
  },
};