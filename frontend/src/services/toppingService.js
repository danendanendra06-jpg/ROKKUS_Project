import { USE_MOCK, apiRequest } from './apiClient';
import { mockStore } from './mockStore';
import { getTodayDateString } from '../utils/date';

const deriveStatus = (stok, min) => {
  if (stok <= 0) return 'Habis';
  if (stok <= min) return 'Menipis';
  return 'Aman';
};

const extractUnitFromNote = (catatan, fallbackUnit) => {
  const match = String(catatan || '').match(/Pembelian topping\s+[\d.]+\s+([a-zA-Z]+)/i);
  return match ? match[1] : fallbackUnit;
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
      stock: t.stok_terkini,
      minThreshold: t.batas_minimum,
      purchases: masukTrx
        .filter((trx) => trx.item_id === t.id)
        .map((trx) => ({
          id: trx.id,
          date: (trx.created_at || '').slice(0, 10),
          qty: trx.jumlah,
          unit: extractUnitFromNote(trx.catatan, t.satuan),
          hargaBeli:
            trx.harga_beli !== null && trx.harga_beli !== undefined
              ? Number(trx.harga_beli)
              : null,
          recordedBy: trx.dicatat_oleh || 'Pemilik ROKKUS',
        })),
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

  async createToppingPurchase({ toppingId, date, qty, unit, hargaBeli, recordedBy }) {
    if (USE_MOCK) return mockStore.createToppingPurchase({ toppingId, date, qty, unit, hargaBeli, recordedBy });

    const parsedHarga =
      hargaBeli !== undefined && hargaBeli !== null && hargaBeli !== ''
        ? Number(hargaBeli)
        : null;

    const res = await apiRequest('/transactions', {
      method: 'POST',
      body: JSON.stringify({
        item_id: Number(toppingId),
        tipe_transaksi: 'masuk',
        jumlah: Math.max(1, Math.round(Number(qty))),
        harga_beli: parsedHarga,
        catatan: `Pembelian topping ${qty} ${unit || 'pcs'} (${date || getTodayDateString()})`,
      }),
    });

    if (unit) {
      await apiRequest(`/stocks/${toppingId}`, {
        method: 'PUT',
        body: JSON.stringify({ satuan: unit }),
      });
    }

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
      .map((t) => ({
        id: t.id,
        toppingId: String(t.item_id),
        toppingName: t.nama_barang,
        date: (t.created_at || '').slice(0, 10),
        qty: t.jumlah,
        unit: extractUnitFromNote(t.catatan, t.satuan),
        hargaBeli:
          t.harga_beli !== null && t.harga_beli !== undefined
            ? Number(t.harga_beli)
            : null,
        recordedBy: t.dicatat_oleh || 'Pemilik ROKKUS',
      }));
  },
};