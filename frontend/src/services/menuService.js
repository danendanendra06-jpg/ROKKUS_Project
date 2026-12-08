import { USE_MOCK, apiRequest } from './apiClient';
import { mockStore } from './mockStore';
import { getTodayDateString } from '../utils/date';

const MENU_CATEGORIES = ['Roti Manis', 'Roti Asin'];

export const menuService = {
  async getMenuItems(category) {
    if (USE_MOCK) return mockStore.getMenuItems(category);

    const [stocksRes, trxRes] = await Promise.all([
      apiRequest('/stocks'),
      apiRequest('/transactions?tipe_transaksi=keluar'),
    ]);

    const allItems = stocksRes?.data || [];
    const today = getTodayDateString();
    const todayKeluar = (trxRes?.data || []).filter(
      (t) => (t.created_at || '').slice(0, 10) === today
    );

    let menus = allItems.filter((item) => MENU_CATEGORIES.includes(item.kategori));
    if (category && category !== 'Semua') {
      menus = menus.filter((item) => item.kategori === category);
    }

    return menus.map((item) => {
      const regex = new RegExp(`${item.nama_barang}\\s+(\\d+)`, 'i');
      const todaySales = todayKeluar.reduce((sum, trx) => {
        const match = (trx.catatan || '').match(regex);
        return sum + (match ? Number(match[1]) : 0);
      }, 0);

      return {
        id: String(item.id),
        name: item.nama_barang,
        category: item.kategori,
        tag: item.penanda || null,
        todaySales,
        harga: item.harga !== undefined && item.harga !== null ? Number(item.harga) : null,
      };
    });
  },

  async createMenuItem(itemData) {
    if (USE_MOCK) return mockStore.createMenuItem(itemData);

    const res = await apiRequest('/stocks', {
      method: 'POST',
      body: JSON.stringify({
        nama_barang: itemData.name.trim(),
        kategori: itemData.category || 'Roti Manis',
        satuan: 'pcs',
        stok_awal: 0,
        batas_minimum: 0,
        penanda: itemData.tag || '',
        harga:
          itemData.harga !== undefined && itemData.harga !== null && itemData.harga !== ''
            ? Number(itemData.harga)
            : null,
      }),
    });

    const created = res.data;
    return {
      id: String(created.id),
      name: created.nama_barang,
      category: created.kategori,
      tag: created.penanda || null,
      todaySales: 0,
      harga: created.harga !== undefined && created.harga !== null ? Number(created.harga) : null,
    };
  },

  async updateMenuItem(id, itemData) {
    if (USE_MOCK) return mockStore.updateMenuItem(id, itemData);

    const res = await apiRequest(`/stocks/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        nama_barang: itemData.name.trim(),
        kategori: itemData.category,
        penanda: itemData.tag || '',
        harga:
          itemData.harga !== undefined && itemData.harga !== null && itemData.harga !== ''
            ? Number(itemData.harga)
            : null,
      }),
    });

    const updated = res.data;
    return {
      id: String(updated.id),
      name: updated.nama_barang,
      category: updated.kategori,
      tag: updated.penanda || null,
      todaySales: 0,
      harga: updated.harga !== undefined && updated.harga !== null ? Number(updated.harga) : null,
    };
  },

  async deleteMenuItem(id) {
    if (USE_MOCK) return mockStore.deleteMenuItem(id);

    await apiRequest(`/stocks/${id}`, { method: 'DELETE' });
    return { success: true };
  },
};