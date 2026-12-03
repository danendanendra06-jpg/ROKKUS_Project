import { USE_MOCK, apiRequest, shouldSimulateAiFail } from './apiClient';
import { mockStore } from './mockStore';
import { getTodayDateString } from '../utils/date';

const MENU_CATEGORIES = ['Roti Manis', 'Roti Asin'];

const roundMaxOneDecimal = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 10) / 10;
};

export const dashboardService = {
  async getSummary() {
    if (USE_MOCK) return mockStore.getDashboardSummary();

    const [dashRes, trxRes] = await Promise.all([
      apiRequest('/dashboard/summary'),
      apiRequest('/transactions'),
    ]);

    const daftarStok = dashRes?.data?.daftar_stok || [];
    const allTrx = trxRes?.data || [];
    const today = getTodayDateString();

    const breadItem = daftarStok.find(
      (i) =>
        i.kategori === 'bahan_utama' ||
        i.nama_barang?.toLowerCase().includes('roti hijau pandan')
    );

    const todayBreadTrx = breadItem
      ? allTrx.filter(
        (t) => t.item_id === breadItem.id && (t.created_at || '').slice(0, 10) === today
      )
      : [];

    const masukHariIni = todayBreadTrx
      .filter((t) => t.tipe_transaksi === 'masuk')
      .reduce((sum, t) => sum + Number(t.jumlah || 0), 0);

    const keluarHariIni = todayBreadTrx
      .filter((t) => t.tipe_transaksi === 'keluar')
      .reduce((sum, t) => sum + Number(t.jumlah || 0), 0);

    const todayKeluar = allTrx.filter(
      (t) => t.tipe_transaksi === 'keluar' && (t.created_at || '').slice(0, 10) === today
    );

    const topSales = daftarStok
      .filter((item) => MENU_CATEGORIES.includes(item.kategori))
      .map((item) => {
        const regex = new RegExp(`${item.nama_barang}\\s+(\\d+)`, 'i');
        const sales = todayKeluar.reduce((sum, trx) => {
          const match = (trx.catatan || '').match(regex);
          return sum + (match ? Number(match[1]) : 0);
        }, 0);
        return { name: item.nama_barang, category: item.kategori, sales };
      })
      .filter((m) => m.sales > 0)
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 7);

    const recentTransactions = allTrx.slice(0, 5).map((t) => {
      const iso = t.created_at ? new Date(t.created_at) : new Date();
      const yyyy = iso.getFullYear();
      const mm = String(iso.getMonth() + 1).padStart(2, '0');
      const dd = String(iso.getDate()).padStart(2, '0');
      const hh = String(iso.getHours()).padStart(2, '0');
      const min = String(iso.getMinutes()).padStart(2, '0');

      return {
        id: t.id,
        datetime: `${yyyy}-${mm}-${dd} ${hh}:${min}`,
        type: t.tipe_transaksi,
        totalQty: Number(t.jumlah || 0),
        details: t.catatan || t.nama_barang || '-',
        stockAfter: t.stok_sesudah,
        recordedBy: t.dicatat_oleh || 'Pemilik ROKKUS',
      };
    });

    return {
      stock: breadItem?.stok_terkini ?? 0,
      masukHariIni,
      keluarHariIni,
      topSales,
      recentTransactions,
    };
  },

  async getAiSummary(shouldFail = false, refreshAi = false) {
    if (USE_MOCK) return mockStore.getAiSummary(shouldFail);

    if (shouldFail || shouldSimulateAiFail()) {
      throw new Error('Layanan AI tidak dapat dihubungi saat ini.');
    }

    const endpoint = refreshAi
      ? '/dashboard/ai-summary?refresh_ai=true'
      : '/dashboard/ai-summary';
    const res = await apiRequest(endpoint);
    const ai = res?.data?.ai;

    const hasAiContent = Boolean(
      ai &&
      (ai.available ||
        ai.ringkasan_harian ||
        (Array.isArray(ai.ml_predictions) && ai.ml_predictions.length > 0) ||
        (Array.isArray(ai.ml_forecasts) && ai.ml_forecasts.length > 0))
    );

    if (!hasAiContent) {
      throw new Error(ai?.message || 'Layanan AI tidak tersedia saat ini.');
    }

    const normalizedForecasts = Array.isArray(ai.ml_forecasts)
      ? ai.ml_forecasts.map((fc) => ({
        ...fc,
        predicted_stock: roundMaxOneDecimal(fc.predicted_stock),
      }))
      : [];

    return {
      available: Boolean(ai.available),
      status: ai.status || 'available',
      cached: Boolean(ai.cached),
      generatedAt: ai.meta_genai?.generated_at || new Date().toISOString(),
      summary:
        ai.ringkasan_harian ||
        'Prediksi Machine Learning berhasil dimuat dari layanan AI.',
      recommendations: Array.isArray(ai.saran_aksi) ? ai.saran_aksi : [],
      mlPredictions: Array.isArray(ai.ml_predictions) ? ai.ml_predictions : [],
      mlForecasts: normalizedForecasts,
      meta: ai.meta_genai || null,
    };
  },
};