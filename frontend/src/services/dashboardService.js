import { USE_MOCK, apiRequest, shouldSimulateAiFail } from './apiClient';
import { mockStore } from './mockStore';
import { getTodayDateString } from '../utils/date';

const MENU_CATEGORIES = ['Roti Manis', 'Roti Asin'];

export function formatHumanAiSummary(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';

  return rawText
    .replace(/\[(?:RESTOCK_URGENT|RESTOCK_REVIEW|RESTOCK_NOW|NO_ACTION|URGENT|WARNING|INFO|[A-Z0-9_]{3,})\]\s*/g, '')
    .replace(/\bEMPTY\s*\(\s*habis\s*\)/gi, 'habis')
    .replace(/\bLOW\s*\(\s*menipis\s*\)/gi, 'menipis')
    .replace(/\bSAFE\s*\(\s*aman\s*\)/gi, 'aman')
    .replace(/\bEMPTY\b/g, 'habis')
    .replace(/\bLOW\b/g, 'menipis')
    .replace(/\bSAFE\b/g, 'aman')
    .replace(/\(\s*(?:==|<=|>=|<|>)\s*[\d.,]+(?:\s*[a-zA-Z%]+)?\s*\)/g, '')
    .replace(/\b(\d+)\.0+\b/g, '$1')
    .replace(/\b(habis|menipis|aman)\s*\(\s*\1\s*\)/gi, '$1')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatStockValueByUnit(value, unit = 'pcs') {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return 0;
  if (String(unit || '').toLowerCase() === 'pcs') {
    return Math.round(num);
  }
  return Number(num.toFixed(2));
}

function normalizeRecommendationItem(rec) {
  const raw =
    typeof rec === 'string'
      ? rec
      : rec?.message || rec?.text || rec?.saran || rec?.aksi || rec?.description || '';

  const upperRaw = raw.toUpperCase();
  const lowerRaw = raw.toLowerCase();

  let badge = 'Saran Operasional';
  let tone = 'info';

  if (
    upperRaw.includes('RESTOCK_URGENT') ||
    upperRaw.includes('EMPTY') ||
    raw.includes('== 0') ||
    lowerRaw.includes('segera restock') ||
    lowerRaw.includes('stok habis')
  ) {
    badge = 'Segera Restock';
    tone = 'urgent';
  } else if (
    upperRaw.includes('RESTOCK_REVIEW') ||
    upperRaw.includes('LOW') ||
    raw.includes('<=') ||
    lowerRaw.includes('menipis') ||
    lowerRaw.includes('perlu restock') ||
    lowerRaw.includes('restock')
  ) {
    badge = 'Perlu Restock';
    tone = 'warning';
  } else if (
    upperRaw.includes('NO_ACTION') ||
    upperRaw.includes('SAFE') ||
    lowerRaw.includes('aman')
  ) {
    badge = 'Kondisi Aman';
    tone = 'safe';
  }

  const cleaned = formatHumanAiSummary(raw)
    .replace(/^[-•*]\s*/, '')
    .trim();

  return {
    badge,
    tone,
    text: cleaned || raw,
  };
}

function buildStockLookup(daftarStok = []) {
  const byId = new Map();
  const byName = new Map();

  daftarStok.forEach((item) => {
    const normalized = {
      id: item.id,
      name: item.nama_barang,
      unit: item.satuan || 'pcs',
      stock: Number(item.stok_terkini ?? 0),
      minThreshold: Number(item.batas_minimum ?? 0),
      category: item.kategori,
    };
    if (item.id != null) {
      byId.set(String(item.id), normalized);
    }
    if (item.nama_barang) {
      byName.set(item.nama_barang.trim().toLowerCase(), normalized);
    }
  });

  return (entry) => {
    const idKey = entry?.item_id ?? entry?.id_barang ?? entry?.id;
    if (idKey != null && byId.has(String(idKey))) {
      return byId.get(String(idKey));
    }
    const nameKey = (entry?.nama_barang || entry?.rasa || entry?.item || '')
      .trim()
      .toLowerCase();
    if (nameKey && byName.has(nameKey)) {
      return byName.get(nameKey);
    }
    if (nameKey) {
      for (const [k, val] of byName.entries()) {
        if (k.includes(nameKey) || nameKey.includes(k)) {
          return val;
        }
      }
    }
    return null;
  };
}

function normalizeStatusLabel(rawStatus) {
  const upper = String(rawStatus || '').trim().toUpperCase();
  if (upper === 'EMPTY' || upper === 'HABIS') {
    return { label: 'Habis', tone: 'urgent' };
  }
  if (upper === 'LOW' || upper === 'MENIPIS' || upper === 'HAMPIR HABIS') {
    return { label: 'Hampir Habis', tone: 'warning' };
  }
  if (upper === 'SAFE' || upper === 'AMAN') {
    return { label: 'Aman', tone: 'safe' };
  }
  return { label: rawStatus || 'Aman', tone: 'info' };
}

function extractConfidencePercent(probabilitas, rawStatus) {
  if (typeof probabilitas === 'number' && Number.isFinite(probabilitas)) {
    return Math.round(probabilitas <= 1 ? probabilitas * 100 : probabilitas);
  }
  if (probabilitas && typeof probabilitas === 'object') {
    const key = String(rawStatus || '').toUpperCase();
    const direct =
      probabilitas[key] ??
      probabilitas[String(rawStatus || '').toLowerCase()] ??
      probabilitas[rawStatus];
    if (typeof direct === 'number' && Number.isFinite(direct)) {
      return Math.round(direct <= 1 ? direct * 100 : direct);
    }
    const vals = Object.values(probabilitas).filter(
      (v) => typeof v === 'number' && Number.isFinite(v)
    );
    if (vals.length > 0) {
      const maxVal = Math.max(...vals);
      return Math.round(maxVal <= 1 ? maxVal * 100 : maxVal);
    }
  }
  return null;
}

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
      const trxDate = t.tanggal_transaksi
        ? String(t.tanggal_transaksi).slice(0, 10)
        : `${yyyy}-${mm}-${dd}`;

      return {
        id: t.id,
        datetime: `${trxDate} ${hh}:${min}`,
        type: t.tipe_transaksi,
        unit: t.satuan || 'pcs',
        totalQty: Number(t.jumlah ?? 0),
        details: t.catatan || t.nama_barang || '-',
        stockAfter:
          t.stok_sesudah !== null && t.stok_sesudah !== undefined
            ? Number(t.stok_sesudah)
            : null,
        recordedBy: t.dicatat_oleh || 'Pemilik ROKKUS',
      };
    });

    return {
      stock: Number(breadItem?.stok_terkini ?? 0),
      masukHariIni: Number(masukHariIni ?? 0),
      keluarHariIni: Number(keluarHariIni ?? 0),
      topSales,
      recentTransactions,
    };
  },

  async getAiSummary(forceRefresh = false, options = {}) {
    const simulateFail = Boolean(options?.simulateFail) || shouldSimulateAiFail();

    if (USE_MOCK) return mockStore.getAiSummary(simulateFail);

    if (simulateFail) {
      throw new Error('Layanan AI tidak dapat dihubungi saat ini.');
    }

    const endpoint = forceRefresh
      ? '/dashboard/ai-summary?refresh_ai=true'
      : '/dashboard/ai-summary';
    const res = await apiRequest(endpoint);
    const ai = res?.data?.ai;
    const daftarStok = res?.data?.daftar_stok || [];

    const hasPredictions = Array.isArray(ai?.ml_predictions) && ai.ml_predictions.length > 0;
    const hasForecasts = Array.isArray(ai?.ml_forecasts) && ai.ml_forecasts.length > 0;

    if (!ai?.ringkasan_harian && !hasPredictions && !hasForecasts) {
      throw new Error(ai?.message || 'Layanan AI tidak tersedia saat ini.');
    }

    const findStockItem = buildStockLookup(daftarStok);

    const rawPredictions =
      Array.isArray(ai?.ml_predictions) && ai.ml_predictions.length > 0
        ? ai.ml_predictions
        : Array.isArray(ai?.klasifikasi_status?.prediksi)
        ? ai.klasifikasi_status.prediksi
        : [];

    const mlPredictions = rawPredictions.map((pred, idx) => {
      const matched = findStockItem(pred);
      const unit = pred.satuan || matched?.unit || 'pcs';
      const { label, tone } = normalizeStatusLabel(pred.status);
      const rawCurrentStock = pred.stok_saat_ini ?? matched?.stock ?? null;

      return {
        id: pred.item_id ?? pred.id_barang ?? matched?.id ?? `pred-${idx}`,
        name: matched?.name || pred.nama_barang || pred.rasa || `Item ${idx + 1}`,
        statusLabel: label,
        statusTone: tone,
        confidence: extractConfidencePercent(pred.probabilitas, pred.status),
        unit,
        currentStock:
          rawCurrentStock != null ? formatStockValueByUnit(rawCurrentStock, unit) : null,
      };
    });

    const rawForecasts = Array.isArray(ai?.ml_forecasts) ? ai.ml_forecasts : [];

    const mlForecasts = rawForecasts.map((fc, idx) => {
      const matched = findStockItem(fc);
      const unit = fc.satuan || matched?.unit || 'pcs';

      const lastPoint =
        Array.isArray(fc.forecast) && fc.forecast.length > 0
          ? fc.forecast[fc.forecast.length - 1]
          : Array.isArray(fc.prediksi_harian) && fc.prediksi_harian.length > 0
          ? fc.prediksi_harian[fc.prediksi_harian.length - 1]
          : null;

      const rawCurrent = fc.stok_saat_ini ?? matched?.stock ?? 0;
      const rawProjected =
        fc.prediksi_stok_akhir ??
        fc.prediksi_h7 ??
        fc.projected_stock ??
        fc.stok_prediksi ??
        lastPoint?.prediksi_stok ??
        lastPoint?.predicted_stock ??
        lastPoint?.stok ??
        0;

      const projectedStock = formatStockValueByUnit(Math.max(0, Number(rawProjected ?? 0)), unit);
      const currentStock = formatStockValueByUnit(rawCurrent, unit);
      const daysUntilEmpty =
        fc.estimasi_hari_habis ?? fc.days_until_empty ?? fc.hari_habis ?? null;

      return {
        id: fc.id_barang ?? fc.item_id ?? matched?.id ?? `fc-${idx}`,
        name: matched?.name || fc.nama_barang || fc.rasa || `Item ${idx + 1}`,
        unit,
        currentStock,
        projectedStock,
        daysUntilEmpty:
          daysUntilEmpty != null && Number.isFinite(Number(daysUntilEmpty))
            ? Math.max(0, Math.round(Number(daysUntilEmpty)))
            : null,
      };
    });

    const recommendations = Array.isArray(ai?.saran_aksi)
      ? ai.saran_aksi.map(normalizeRecommendationItem).filter((r) => Boolean(r.text))
      : [];

    return {
      generatedAt: new Date().toISOString(),
      cached: Boolean(ai?.cached),
      summary: formatHumanAiSummary(ai?.ringkasan_harian || ''),
      recommendations,
      mlPredictions,
      mlForecasts,
    };
  },
};
