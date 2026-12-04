import { USE_MOCK, apiRequest } from './apiClient';
import { mockStore } from './mockStore';
import { getTodayDateString } from '../utils/date';

const WEIGHT_UNITS = ['gram', 'kg'];

const normalizeUnit = (unit) => {
  const u = String(unit || '').trim().toLowerCase();
  if (u === 'g' || u === 'gr' || u === 'gram') return 'gram';
  if (u === 'kg' || u === 'kilogram') return 'kg';
  return u;
};

export const isWeightUnit = (unit) => WEIGHT_UNITS.includes(normalizeUnit(unit));

export const isCompatibleToppingUnit = (purchaseUnit, baseUnit) => {
  const from = normalizeUnit(purchaseUnit);
  const to = normalizeUnit(baseUnit);
  if (!from || !to) return true;
  if (from === to) return true;
  // Hanya konversi antar satuan berat (gram <-> kg) yang diizinkan
  return WEIGHT_UNITS.includes(from) && WEIGHT_UNITS.includes(to);
};

export const getCompatibleUnits = () => ['gram', 'kg', 'pack', 'toples'];

export const convertUnit = (qty, fromUnit, toUnit) => {
  const num = Number(qty);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error('Jumlah pembelian harus lebih dari 0');
  }

  const from = normalizeUnit(fromUnit);
  const to = normalizeUnit(toUnit);

  if (!from || !to || from === to) {
    return Math.round(num * 10000) / 10000;
  }

  if (from === 'gram' && to === 'kg') {
    return Math.round((num / 1000) * 10000) / 10000;
  }

  if (from === 'kg' && to === 'gram') {
    return Math.round(num * 1000 * 100) / 100;
  }

  throw new Error(
    `Satuan '${fromUnit}' tidak dapat dikonversi otomatis ke '${toUnit}'. Gunakan satuan yang sesuai dengan stok dasar item.`
  );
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
    qty: Number(fallbackQty ?? 0),
    unit: fallbackUnit,
  };
};

const extractDateFromRecord = (trx) => {
  if (trx.tanggal_transaksi && /^\d{4}-\d{2}-\d{2}/.test(String(trx.tanggal_transaksi))) {
    return String(trx.tanggal_transaksi).slice(0, 10);
  }
  const noteDateMatch = String(trx.catatan || '').match(/\((\d{4}-\d{2}-\d{2})\)/);
  if (noteDateMatch) {
    return noteDateMatch[1];
  }
  return (trx.created_at || '').slice(0, 10);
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
      status: t.status_manual || 'Aman',
      stock: Number(t.stok_terkini ?? 0),
      minThreshold: Number(t.batas_minimum ?? 0),
      purchases: masukTrx
        .filter((trx) => trx.item_id === t.id)
        .map((trx) => {
          const parsed = parsePurchaseNote(trx.catatan, trx.jumlah, t.satuan);
          return {
            id: trx.id,
            date: extractDateFromRecord(trx),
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

    await apiRequest(`/stocks/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status_manual: status }),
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

    const detail = await apiRequest(`/stocks/${toppingId}`);
    const baseUnit = detail?.data?.satuan || unit || 'pack';
    const purchaseUnit = unit || baseUnit;
    const purchaseDate = date || getTodayDateString();

    // Validasi ketat dan konversi kg <-> gram (melempar error jika satuan tidak kompatibel)
    const convertedQty = convertUnit(qty, purchaseUnit, baseUnit);

    const conversionInfo =
      normalizeUnit(purchaseUnit) !== normalizeUnit(baseUnit)
        ? ` (+${convertedQty} ${baseUnit})`
        : '';

    const res = await apiRequest('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        item_id: Number(toppingId),
        tipe_transaksi: 'masuk',
        jumlah: convertedQty,
        harga_beli: parsedHarga,
        satuan_beli: purchaseUnit,
        tanggal: purchaseDate,
        catatan: `Pembelian topping ${qty} ${purchaseUnit}${conversionInfo} (${purchaseDate})`,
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
          date: extractDateFromRecord(t),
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
