const axios = require('axios');
const pool = require('../config/db');

const AI_CACHE_TTL_MS = 5 * 60 * 1000; // 5 menit
let aiResponseCache = null;

const invalidateAiCache = () => {
  aiResponseCache = null;
};

const toFiniteNonNegative = (num) => {
  const parsed = Number(num);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
};

const round2 = (num) => Math.round(toFiniteNonNegative(num) * 100) / 100;

// Tanggal hari ini format YYYY-MM-DD sesuai zona waktu WIB (Asia/Jakarta)
const getTodayDateWIB = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === 'year').value;
  const month = parts.find((p) => p.type === 'month').value;
  const day = parts.find((p) => p.type === 'day').value;

  return `${year}-${month}-${day}`;
};

const getDashboardData = async (req, res) => {
  try {
    const stocksResult = await pool.query(`
      SELECT 
        i.id,
        i.nama_barang,
        i.kategori,
        i.satuan,
        i.stok_awal,
        i.stok_terkini,
        i.batas_minimum,
        CASE 
          WHEN i.stok_terkini = 0 THEN 'habis'
          WHEN i.stok_terkini <= i.batas_minimum THEN 'menipis'
          ELSE 'aman'
        END AS status_dasar,
        i.updated_at,
        COALESCE(SUM(CASE WHEN t.tipe_transaksi = 'masuk' AND t.created_at >= CURRENT_DATE THEN t.jumlah ELSE 0 END), 0) AS barang_masuk_hari_ini,
        COALESCE(SUM(CASE WHEN t.tipe_transaksi = 'keluar' AND t.created_at >= CURRENT_DATE THEN t.jumlah ELSE 0 END), 0) AS barang_keluar_hari_ini,
        COALESCE(SUM(CASE WHEN t.tipe_transaksi = 'masuk' AND t.created_at >= CURRENT_DATE - INTERVAL '6 days' THEN t.jumlah ELSE 0 END), 0) AS total_masuk_7h,
        COALESCE(SUM(CASE WHEN t.tipe_transaksi = 'keluar' AND t.created_at >= CURRENT_DATE - INTERVAL '6 days' THEN t.jumlah ELSE 0 END), 0) AS total_keluar_7h
      FROM items i
      LEFT JOIN stock_transactions t ON t.item_id = i.id
      GROUP BY i.id
      ORDER BY i.id ASC
    `);

    const recentTrxResult = await pool.query(`
      SELECT 
        t.id, t.item_id, i.nama_barang, i.satuan,
        t.tipe_transaksi, t.jumlah, t.stok_sebelum, t.stok_sesudah,
        TO_CHAR(COALESCE(t.tanggal_transaksi, t.created_at::date), 'YYYY-MM-DD') AS tanggal_transaksi,
        t.catatan, u.nama AS dicatat_oleh, t.created_at
      FROM stock_transactions t
      JOIN items i ON t.item_id = i.id
      LEFT JOIN users u ON t.user_id = u.id
      ORDER BY COALESCE(t.tanggal_transaksi, t.created_at::date) DESC, t.created_at DESC, t.id DESC
      LIMIT 10
    `);

    const history7dResult = await pool.query(`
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
        t.created_at
      FROM stock_transactions t
      JOIN items i ON t.item_id = i.id
      WHERE COALESCE(t.tanggal_transaksi, t.created_at::date) >= CURRENT_DATE - INTERVAL '7 days'
      ORDER BY COALESCE(t.tanggal_transaksi, t.created_at::date) ASC, t.created_at ASC, t.id ASC
    `);

    const rawItems = stocksResult.rows;
    const recentTransactions = recentTrxResult.rows;
    const transactions7d = history7dResult.rows;

    const items = rawItems.map((row) => ({
      id: row.id,
      nama_barang: row.nama_barang,
      kategori: row.kategori,
      satuan: row.satuan,
      stok_awal: row.stok_awal,
      stok_terkini: row.stok_terkini,
      batas_minimum: row.batas_minimum,
      status_dasar: row.status_dasar,
      updated_at: row.updated_at,
    }));

    const ringkasanStok = {
      total_barang: items.length,
      stok_aman: items.filter((i) => i.status_dasar === 'aman').length,
      stok_menipis: items.filter((i) => i.status_dasar === 'menipis').length,
      stok_habis: items.filter((i) => i.status_dasar === 'habis').length,
    };

    // Filter hanya inventaris fisik (bahan_utama & topping); kecualikan varian menu bersaldo 0
    const PHYSICAL_CATEGORIES = new Set(['bahan_utama', 'topping']);
    const aiRawItems = rawItems.filter((row) =>
      PHYSICAL_CATEGORIES.has(String(row.kategori || '').trim().toLowerCase())
    );

    const buildMlPayloadItems = () =>
      aiRawItems.map((row) => {
        const stokSaatIni = toFiniteNonNegative(row.stok_terkini);
        const batasMinimum = toFiniteNonNegative(row.batas_minimum);
        const barangMasuk = toFiniteNonNegative(row.barang_masuk_hari_ini);
        const barangKeluar = toFiniteNonNegative(row.barang_keluar_hari_ini);
        const totalMasuk7h = toFiniteNonNegative(row.total_masuk_7h);
        const totalKeluar7h = toFiniteNonNegative(row.total_keluar_7h);
        const avgKeluar7h = round2(totalKeluar7h / 7);

        let daysOfCover = 0;
        if (stokSaatIni > 0) {
          daysOfCover = avgKeluar7h > 0 ? Math.min(30, round2(stokSaatIni / avgKeluar7h)) : 30;
        }

        let rasioStok = 0;
        if (batasMinimum > 0) {
          rasioStok = round2(stokSaatIni / batasMinimum);
        } else if (stokSaatIni > 0) {
          rasioStok = round2(stokSaatIni);
        }

        const rawCat = row.kategori && String(row.kategori).trim() ? String(row.kategori).trim() : 'roti_kukus';
        const mappedCat = rawCat.toLowerCase() === 'bahan_utama' ? 'roti_kukus' : rawCat;

        return {
          stok_saat_ini: stokSaatIni,
          batas_minimum: batasMinimum,
          barang_masuk: barangMasuk,
          barang_keluar: barangKeluar,
          avg_keluar_7h: avgKeluar7h,
          days_of_cover: daysOfCover,
          rasio_stok: rasioStok,
          total_masuk_7h: totalMasuk7h,
          total_keluar_7h: totalKeluar7h,
          kategori: mappedCat,
          rasa: row.nama_barang && String(row.nama_barang).trim() ? String(row.nama_barang).trim() : 'original',
        };
      });

    const genAiPayloadItems = aiRawItems.map((row) => {
      const totalMasuk7h = toFiniteNonNegative(row.total_masuk_7h);
      const totalKeluar7h = toFiniteNonNegative(row.total_keluar_7h);
      const avgKeluar7h = round2(totalKeluar7h / 7);
      const rawCat = row.kategori && String(row.kategori).trim() ? String(row.kategori).trim() : 'umum';
      const mappedCategory = rawCat.toLowerCase() === 'bahan_utama' ? 'roti_kukus' : rawCat;

      return {
        id: row.id !== null && row.id !== undefined ? String(row.id) : null,
        name: row.nama_barang && String(row.nama_barang).trim() ? String(row.nama_barang).trim() : 'Tanpa Nama',
        current_stock: toFiniteNonNegative(row.stok_terkini),
        minimum_stock: toFiniteNonNegative(row.batas_minimum),
        unit: row.satuan && String(row.satuan).trim() ? String(row.satuan).trim() : 'pcs',
        category: mappedCategory,
        total_masuk: toFiniteNonNegative(row.barang_masuk_hari_ini),
        total_keluar: toFiniteNonNegative(row.barang_keluar_hari_ini),
        avg_keluar_7h: avgKeluar7h,
        total_masuk_7h: totalMasuk7h,
        total_keluar_7h: totalKeluar7h,
      };
    });

    const genAiPayload = {
      date: getTodayDateWIB(),
      store_name: 'UMKM ROKKUS Mardani Raya',
      items: genAiPayloadItems,
      transactions_7d: transactions7d.map((t) => ({
        id: t.id,
        item_id: String(t.item_id),
        nama_barang: t.nama_barang,
        kategori: t.kategori,
        satuan: t.satuan,
        tipe_transaksi: t.tipe_transaksi,
        jumlah: Number(t.jumlah || 0),
        harga_beli: t.harga_beli !== null && t.harga_beli !== undefined ? Number(t.harga_beli) : null,
        tanggal_transaksi: t.tanggal_transaksi,
        created_at: t.created_at,
      })),
    };

    const forceRefreshAi = String(req.query?.refresh_ai || '').toLowerCase() === 'true';
    const isCacheValid =
      !forceRefreshAi &&
      aiResponseCache &&
      Date.now() - aiResponseCache.timestamp < AI_CACHE_TTL_MS;

    let aiPayload;

    if (isCacheValid) {
      aiPayload = { ...aiResponseCache.data, cached: true };
    } else {
      let aiClassification = null;
      let aiSummary = null;
      let aiSuggestedActions = [];
      let aiMlPredictions = [];
      let aiMlForecasts = [];
      let aiGenMeta = null;
      let mlAvailable = false;
      let genAiAvailable = false;

      const mlApiUrl = process.env.ML_API_URL;
      const genAiApiUrl = process.env.GENAI_API_URL;

      // 1. Jalur Utama Tunggal: GenAI (internal memanggil ML)
      if (genAiApiUrl && genAiPayloadItems.length > 0) {
        try {
          const genRes = await axios.post(
            `${genAiApiUrl}/api/v1/summary/daily`,
            genAiPayload,
            { timeout: 25000 }
          );
          genAiAvailable = true;
          const genData = genRes.data;
          const summaryData = genData?.data;

          const extractedSummary =
            summaryData?.summary ||
            genData?.summary ||
            genData?.ringkasan ||
            null;

          aiSummary = typeof extractedSummary === 'string' ? extractedSummary : null;
          aiSuggestedActions = Array.isArray(summaryData?.suggested_actions)
            ? summaryData.suggested_actions
            : [];
          aiMlPredictions = Array.isArray(genData?.ml_predictions)
            ? genData.ml_predictions
            : Array.isArray(summaryData?.ml_predictions)
            ? summaryData.ml_predictions
            : [];
          aiMlForecasts = Array.isArray(genData?.ml_forecasts)
            ? genData.ml_forecasts
            : Array.isArray(summaryData?.ml_forecasts)
            ? summaryData.ml_forecasts
            : [];
          aiGenMeta = summaryData?.meta || null;

          if (aiMlPredictions.length > 0 && aiMlForecasts.length > 0) {
            mlAvailable = true;
            console.log(
              '[AI] GenAI sehat & mengembalikan ml_predictions + ml_forecasts; pemanggilan langsung ke ML_API_URL dilewati.'
            );
          }

          if (aiSummary) {
            try {
              await pool.query(
                'INSERT INTO ai_summaries (ringkasan, sumber) VALUES ($1, $2)',
                [aiSummary, 'generative_ai']
              );
            } catch (insertErr) {
              console.error('Gagal menyimpan ringkasan AI ke ai_summaries:', insertErr.message);
            }
          }
        } catch (genErr) {
          console.error(
            'Layanan GenAI tidak dapat diakses:',
            genErr?.response?.data || genErr?.message
          );
        }
      }

      // 2. Fallback Kondisional ke ML_API_URL hanya jika GenAI gagal atau ml_predictions/ml_forecasts kosong
      const needPredictFallback = aiMlPredictions.length === 0;
      const needForecastFallback = aiMlForecasts.length === 0;

      if ((needPredictFallback || needForecastFallback) && mlApiUrl && aiRawItems.length > 0) {
        const mlPayloadItems = buildMlPayloadItems();

        if (needPredictFallback) {
          try {
            const mlRes = await axios.post(
              `${mlApiUrl}/ml/predict-status`,
              { items: mlPayloadItems },
              { timeout: 15000 }
            );
            mlAvailable = true;
            const mlData = mlRes.data;
            const prediksiTerpetakan = Array.isArray(mlData?.prediksi)
              ? mlData.prediksi.map((pred, idx) => ({
                  item_id: aiRawItems[idx]?.id ?? null,
                  nama_barang: aiRawItems[idx]?.nama_barang ?? null,
                  status: pred.status,
                  probabilitas: pred.probabilitas,
                  versi_model: pred.versi_model,
                }))
              : [];

            aiClassification = {
              total_items: mlData?.total_items ?? prediksiTerpetakan.length,
              prediksi: prediksiTerpetakan,
            };
            aiMlPredictions = prediksiTerpetakan.map((p) => ({
              rasa: p.nama_barang || 'Item',
              status: p.status,
              probabilitas: p.probabilitas,
              versi_model: p.versi_model,
            }));
          } catch (mlErr) {
            console.error(
              'Fallback ML predict-status gagal:',
              mlErr?.response?.data || mlErr?.message
            );
          }
        }

        if (needForecastFallback) {
          try {
            const forecastItems = aiRawItems.map((row, idx) => {
              const feat = mlPayloadItems[idx];
              return {
                id_barang: String(row.id),
                nama_barang: row.nama_barang,
                batas_minimum: feat.batas_minimum,
                stok_saat_ini: feat.stok_saat_ini,
                barang_masuk: feat.barang_masuk,
                barang_keluar: feat.barang_keluar,
                avg_keluar_7h: feat.avg_keluar_7h,
                total_masuk_7h: feat.total_masuk_7h,
                total_keluar_7h: feat.total_keluar_7h,
                kategori: feat.kategori,
                rasa: feat.rasa,
              };
            });
            const fcRes = await axios.post(
              `${mlApiUrl}/ml/forecast-stock`,
              { items: forecastItems, horizon_days: 7 },
              { timeout: 15000 }
            );
            if (Array.isArray(fcRes.data?.results)) {
              aiMlForecasts = fcRes.data.results;
              mlAvailable = true;
            }
          } catch (fcErr) {
            console.error(
              'Fallback ML forecast-stock gagal:',
              fcErr?.response?.data || fcErr?.message
            );
          }
        }
      }

      if (aiMlPredictions.length > 0 && aiMlForecasts.length > 0) {
        mlAvailable = true;
      }

      let aiStatus = 'unavailable';
      let aiMessage = 'Layanan AI tidak tersedia';

      if (mlAvailable && genAiAvailable) {
        aiStatus = 'available';
        aiMessage = 'Layanan ML dan GenAI aktif';
      } else if (mlAvailable) {
        aiStatus = 'partial';
        aiMessage = 'Layanan ML aktif, layanan GenAI tidak tersedia';
      } else if (genAiAvailable) {
        aiStatus = 'partial';
        aiMessage = 'Layanan GenAI aktif, layanan ML tidak tersedia';
      }

      const savedSummaries = await pool.query(
        'SELECT id, ringkasan, created_at FROM ai_summaries ORDER BY created_at DESC LIMIT 5'
      );

      aiPayload = {
        available: genAiAvailable || mlAvailable,
        cached: false,
        status: aiStatus,
        message: aiMessage,
        klasifikasi_status: aiClassification,
        ringkasan_harian: aiSummary,
        saran_aksi: aiSuggestedActions,
        ml_predictions: aiMlPredictions,
        ml_forecasts: aiMlForecasts,
        meta_genai: aiGenMeta,
        riwayat_ringkasan: savedSummaries.rows,
      };

      if (genAiAvailable || mlAvailable) {
        aiResponseCache = {
          data: aiPayload,
          timestamp: Date.now(),
        };
      }
    }

    return res.status(200).json({
      status: 'success',
      message: 'Data dashboard berhasil diambil',
      data: {
        ringkasan_stok: ringkasanStok,
        daftar_stok: items,
        riwayat_transaksi_terbaru: recentTransactions,
        ai: aiPayload,
      },
    });
  } catch (error) {
    console.error('Error getDashboardData:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat data dashboard',
    });
  }
};

module.exports = { getDashboardData, invalidateAiCache };