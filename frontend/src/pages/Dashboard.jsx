import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { dashboardService } from '../services/dashboardService';
import StatusBadge from '../components/StatusBadge';
import { CardSkeleton } from '../components/Skeleton';
import ErrorState from '../components/ErrorState';
import { getBreadStockStatus } from '../utils/calculations';
import { formatDateTimeIndo } from '../utils/date';
import { LOW_STOCK_THRESHOLD } from '../config/constants';
import {
  Boxes,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Sparkles,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';

const ACTION_TAG_CONFIG = {
  RESTOCK_URGENT: {
    label: 'Segera Restock',
    badgeClass: 'bg-red-500/20 text-red-200 border-red-400/40',
  },
  CRITICAL: {
    label: 'Segera Restock',
    badgeClass: 'bg-red-500/20 text-red-200 border-red-400/40',
  },
  OUT_OF_STOCK: {
    label: 'Stok Habis',
    badgeClass: 'bg-red-500/20 text-red-200 border-red-400/40',
  },
  RESTOCK_REVIEW: {
    label: 'Perlu Restock',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  },
  RESTOCK: {
    label: 'Perlu Restock',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  },
  LOW_STOCK: {
    label: 'Stok Menipis',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  },
  MONITOR: {
    label: 'Perlu Dipantau',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
  },
  WARNING: {
    label: 'Perhatian',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  },
};

const parseOperationalRecommendations = (recommendations = []) => {
  const actionable = [];
  let safeCount = 0;

  (Array.isArray(recommendations) ? recommendations : []).forEach((item) => {
    const rawText =
      typeof item === 'string'
        ? item
        : item?.message || item?.text || item?.recommendation || '';
    const trimmed = String(rawText || '').trim();
    if (!trimmed) return;

    const tagMatch = trimmed.match(/^\[([A-Z0-9_-]+)\]\s*(.*)$/i);
    const rawCode = tagMatch
      ? tagMatch[1].toUpperCase()
      : String(item?.action_code || item?.tag || '').toUpperCase();
    const cleanedText = (tagMatch ? tagMatch[2] : trimmed)
      .replace(/\[[A-Z0-9_-]+\]\s*/gi, '')
      .trim();

    if (
      rawCode === 'NO_ACTION' ||
      rawCode === 'SAFE' ||
      rawCode === 'AMAN' ||
      rawCode === 'NONE'
    ) {
      safeCount += 1;
      return;
    }

    const config = rawCode
      ? ACTION_TAG_CONFIG[rawCode] || {
        label: 'Perlu Tinjauan',
        badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
      }
      : {
        label: 'Rekomendasi',
        badgeClass: 'bg-brand-accent/20 text-brand-accent border-brand-accent/40',
      };

    if (cleanedText) {
      actionable.push({
        code: rawCode || 'INFO',
        label: config.label,
        badgeClass: config.badgeClass,
        text: cleanedText,
      });
    }
  });

  return { actionable, safeCount };
};

const formatForecastStock = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  const rounded = Math.round(num * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

export default function Dashboard() {
  const [summaryData, setSummaryData] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [summaryError, setSummaryError] = useState(null);

  // AI Summary State (Independent Loading & Error Handling)
  const [aiData, setAiData] = useState(null);
  const [loadingAi, setLoadingAi] = useState(true);
  const [refreshingAi, setRefreshingAi] = useState(false);
  const [aiError, setAiError] = useState(null);

  // Dev Switch triggered strictly by URL parameter ?simulateAiFail=1
  const [searchParams] = useSearchParams();
  const simulateAiFail = searchParams.get('simulateAiFail') === '1';

  const navigate = useNavigate();

  // Load Main Dashboard Summary
  const loadSummary = async () => {
    try {
      setLoadingSummary(true);
      setSummaryError(null);
      const data = await dashboardService.getSummary();
      setSummaryData(data);
    } catch (err) {
      setSummaryError(err.message || 'Gagal memuat data. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoadingSummary(false);
    }
  };

  // Load AI Summary Independently (with optional forceRefresh)
  const loadAiSummary = async (shouldFail, forceRefresh = false) => {
    try {
      if (forceRefresh) {
        setRefreshingAi(true);
      } else {
        setLoadingAi(true);
      }
      setAiError(null);
      const data = await dashboardService.getAiSummary(shouldFail, forceRefresh);
      setAiData(data);
    } catch (err) {
      setAiError(
        'Layanan AI tidak tersedia. Stok dan riwayat transaksi tetap dapat dilihat.'
      );
    } finally {
      setLoadingAi(false);
      setRefreshingAi(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  useEffect(() => {
    loadAiSummary(simulateAiFail, false);
  }, [simulateAiFail]);

  const parsedRecommendations = useMemo(
    () => parseOperationalRecommendations(aiData?.recommendations || []),
    [aiData?.recommendations]
  );

  if (loadingSummary) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (summaryError) {
    return <ErrorState message={summaryError} onRetry={loadSummary} />;
  }

  const currentStock = summaryData?.stock ?? 0;
  const status = getBreadStockStatus(currentStock, LOW_STOCK_THRESHOLD);
  const chartData = summaryData?.topSales || [];
  const isAiBusy = loadingAi || refreshingAi;

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Panel Pengawasan Eksekutif
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
              View-Only
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800">
            Dashboard Manajer
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitoring performa perputaran stok roti hijau pandan & analitik penjualan hari ini
          </p>
        </div>

        {/* Status Indicator */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-brand-cream border border-brand-accent/20 text-xs font-semibold text-slate-700">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Sistem Berjalan Normal</span>
        </div>
      </div>

      {/* 1. Main 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {/* Card 1: Stok Roti Saat Ini */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Stok Roti Saat Ini
            </span>
            <div className="w-10 h-10 rounded-xl bg-brand-cream flex items-center justify-center text-brand-dark">
              <Boxes className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-black text-slate-900 tabular-nums">
                {currentStock}
              </span>
              <span className="text-sm font-bold text-slate-500">pcs</span>
            </div>
            <div className="mt-3">
              <StatusBadge status={status} size="md" />
            </div>
          </div>
        </div>

        {/* Card 2: Roti Masuk Hari Ini */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Roti Masuk Hari Ini
            </span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-black text-emerald-700 tabular-nums">
                +{summaryData?.masukHariIni ?? 0}
              </span>
              <span className="text-sm font-bold text-slate-500">pcs</span>
            </div>
            <p className="text-xs text-slate-400 mt-2">
              Pasokan roti matang dari dapur produksi
            </p>
          </div>
        </div>

        {/* Card 3: Roti Keluar Hari Ini */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Roti Keluar Hari Ini
            </span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-black text-amber-700 tabular-nums">
                -{summaryData?.keluarHariIni ?? 0}
              </span>
              <span className="text-sm font-bold text-slate-500">pcs</span>
            </div>
            <p className="text-xs text-slate-400 mt-2">
              Terjual ke pelanggan gerai Mardani
            </p>
          </div>
        </div>
      </div>

      {/* 2. Ringkasan Harian AI Card (INDEPENDENT LOADING & ERROR BOUNDARY) */}
      <div className="bg-gradient-to-br from-slate-900 to-brand-dark text-white rounded-3xl p-6 sm:p-8 shadow-lg border border-slate-800 relative overflow-hidden">
        {/* Subtle glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-brand-light/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-brand-accent/20 border border-brand-accent/30 flex items-center justify-center text-brand-accent">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <span>Ringkasan Harian</span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-brand-accent text-slate-900 tracking-wider">
                  AI
                </span>
              </h3>
            </div>

            <button
              type="button"
              onClick={() => loadAiSummary(simulateAiFail, true)}
              disabled={isAiBusy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-60 disabled:cursor-not-allowed border border-white/15 text-xs font-semibold text-brand-cream transition-all"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-brand-accent ${refreshingAi ? 'animate-spin' : ''
                  }`}
              />
              <span>
                {refreshingAi ? 'Memperbarui Analisis...' : 'Perbarui Analisis AI'}
              </span>
            </button>
          </div>

          {/* AI Loading State: Dedicated Skeleton (Initial Load or Manual Refresh) */}
          {isAiBusy && (
            <div className="space-y-2 py-2">
              <div className="h-4 bg-white/10 rounded-lg animate-pulse w-full" />
              <div className="h-4 bg-white/10 rounded-lg animate-pulse w-5/6" />
              <div className="h-4 bg-white/10 rounded-lg animate-pulse w-2/3" />
            </div>
          )}

          {/* AI Failure State: Friendly informative fallback message */}
          {!isAiBusy && aiError && (
            <div className="p-4 rounded-2xl bg-red-950/40 border border-red-500/30 text-red-200 text-xs sm:text-sm flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Layanan AI tidak tersedia.</p>
                <p className="mt-0.5 opacity-90">
                  Stok dan riwayat transaksi tetap dapat dilihat dan berfungsi normal.
                </p>
              </div>
            </div>
          )}

          {/* AI Success State: Insights text & parsed recommendations */}
          {!isAiBusy && !aiError && aiData && (
            <div className="space-y-4 pt-1">
              <p className="text-sm text-brand-cream/90 leading-relaxed font-normal">
                {aiData.summary}
              </p>

              {(parsedRecommendations.actionable.length > 0 ||
                parsedRecommendations.safeCount > 0) && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-accent block">
                      Rekomendasi Operasional:
                    </span>

                    {parsedRecommendations.actionable.map((rec, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2.5 text-xs text-white/90 bg-white/5 rounded-xl px-3 py-2 border border-white/10"
                      >
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border shrink-0 mt-0.5 ${rec.badgeClass}`}
                        >
                          {rec.label}
                        </span>
                        <span className="leading-relaxed">{rec.text}</span>
                      </div>
                    ))}

                    {parsedRecommendations.safeCount > 0 && (
                      <div className="flex items-center gap-2 text-xs text-emerald-200/90 pt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>
                          {parsedRecommendations.actionable.length > 0
                            ? 'Semua bahan baku lainnya dalam kondisi aman.'
                            : 'Semua bahan baku dalam kondisi aman.'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

              {/* ML Predictions & Forecasts Grid */}
              {((aiData.mlPredictions && aiData.mlPredictions.length > 0) ||
                (aiData.mlForecasts && aiData.mlForecasts.length > 0)) && (
                  <div className="pt-3 border-t border-white/10 grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* ML Predictions: Klasifikasi Risiko Stok */}
                    {aiData.mlPredictions && aiData.mlPredictions.length > 0 && (
                      <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-accent">
                            Prediksi Status Stok (ML)
                          </span>
                          <span className="text-[10px] text-white/60">
                            {aiData.mlPredictions.length} item
                          </span>
                        </div>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {aiData.mlPredictions.map((pred, idx) => {
                            const st = String(pred.status || '').toLowerCase();
                            const badgeClass =
                              st === 'habis'
                                ? 'bg-red-500/20 text-red-200 border-red-400/30'
                                : st === 'menipis'
                                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/30'
                                  : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30';
                            const conf = pred.probabilitas?.[st];
                            return (
                              <div
                                key={idx}
                                className="flex items-center justify-between gap-2 text-xs bg-black/20 rounded-xl px-3 py-2"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-white truncate">
                                    {pred.rasa || pred.nama_barang || `Item ${idx + 1}`}
                                  </p>
                                  {pred.versi_model && (
                                    <p className="text-[10px] text-white/50">
                                      Model: {pred.versi_model}
                                    </p>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {typeof conf === 'number' && (
                                    <span className="text-[10px] text-white/70 tabular-nums">
                                      {Math.round(conf * 100)}%
                                    </span>
                                  )}
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${badgeClass}`}
                                  >
                                    {pred.status || '-'}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* ML Forecasts: Proyeksi Stok 7 Hari */}
                    {aiData.mlForecasts && aiData.mlForecasts.length > 0 && (
                      <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-accent">
                            Proyeksi Stok 7 Hari (ML Forecast)
                          </span>
                          <span className="text-[10px] text-white/60">
                            Horizon H+7
                          </span>
                        </div>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {aiData.mlForecasts.map((fc, idx) => {
                            const st = String(fc.predicted_status || '').toLowerCase();
                            const badgeClass =
                              st === 'habis'
                                ? 'bg-red-500/20 text-red-200 border-red-400/30'
                                : st === 'menipis'
                                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/30'
                                  : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30';
                            return (
                              <div
                                key={fc.id_barang || idx}
                                className="flex items-center justify-between gap-2 text-xs bg-black/20 rounded-xl px-3 py-2"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-white truncate">
                                    {fc.nama_barang || fc.id_barang || `Item ${idx + 1}`}
                                  </p>
                                  <p className="text-[10px] text-white/60 tabular-nums">
                                    Min: {fc.batas_minimum ?? 0} pcs • H+{fc.horizon_days || 7}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="font-bold text-white tabular-nums">
                                    {formatForecastStock(fc.predicted_stock)} pcs
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${badgeClass}`}
                                  >
                                    {fc.predicted_status || '-'}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
            </div>
          )}
        </div>
      </div>

      {/* 3. Horizontal Bar Chart: Penjualan per Menu Hari Ini */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-slate-800">
              Penjualan per Menu Hari Ini
            </h3>
            <p className="text-xs sm:text-sm text-slate-500">
              Varian menu terlaris yang terjual di gerai Mardani Raya hari ini
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-brand-cream text-brand-dark flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {chartData.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center italic">
            Belum ada penjualan menu yang tercatat hari ini.
          </p>
        ) : (
          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 30, bottom: 5 }}
              >
                <XAxis
                  type="number"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#1E293B', fontWeight: 600 }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                  width={110}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(154, 195, 81, 0.1)' }}
                  formatter={(val) => [`${val} pcs`, 'Terjual']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                />
                <Bar dataKey="sales" radius={[0, 8, 8, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index === 0 ? '#9AC351' : index === 1 ? '#386438' : '#88AE43'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 4. Riwayat Transaksi Terbaru (5 items) */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-slate-800">
              Riwayat Transaksi Terbaru
            </h3>
            <p className="text-xs sm:text-sm text-slate-500">
              5 catatan pergerakan stok roti terakhir
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/riwayat')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-dark hover:text-brand-lightHover transition-colors"
          >
            <span>Lihat Semua Riwayat</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {(!summaryData?.recentTransactions || summaryData.recentTransactions.length === 0) ? (
          <div className="p-8 text-center text-slate-400 text-sm italic">
            Belum ada riwayat transaksi terbaru.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-100">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-brand-creamLight border-b border-slate-100 text-slate-600 font-bold text-xs uppercase tracking-wider">
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-4">Jenis</th>
                  <th className="py-3 px-4 text-right">Total Roti</th>
                  <th className="py-3 px-4">Rincian</th>
                  <th className="py-3 px-4">Dicatat Oleh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summaryData?.recentTransactions?.map((trx) => (
                  <tr key={trx.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap text-xs">
                      {formatDateTimeIndo(trx.datetime)}
                    </td>
                    <td className="py-3 px-4">
                      {trx.type === 'masuk' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300">
                          <ArrowDownLeft className="w-3 h-3 text-emerald-600" />
                          <span>Masuk</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-300">
                          <ArrowUpRight className="w-3 h-3 text-amber-600" />
                          <span>Keluar</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-black tabular-nums text-xs whitespace-nowrap">
                      <span
                        className={
                          trx.type === 'masuk'
                            ? 'text-emerald-700'
                            : 'text-slate-900'
                        }
                      >
                        {trx.type === 'masuk' ? `+${trx.totalQty}` : `-${trx.totalQty}`}{' '}
                        <span className="text-[10px] font-normal text-slate-500">pcs</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 text-xs max-w-xs truncate">
                      {trx.details}
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-xs whitespace-nowrap">
                      {trx.recordedBy || 'Budi Santoso'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}