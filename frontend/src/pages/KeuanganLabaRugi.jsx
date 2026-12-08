import React, { useState, useEffect } from 'react';
import { financeService } from '../services/financeService';
import { CardSkeleton, TableSkeleton } from '../components/Skeleton';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { formatRupiah, formatRupiahCompact } from '../utils/currency';
import {
  formatDateIndo,
  getCurrentMonthString,
  getMonthRange,
  getPastDateString,
  getPreviousMonthString,
  getTodayDateString,
} from '../utils/date';
import {
  TrendingUp,
  TrendingDown,
  Receipt,
  Percent,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';

export default function KeuanganLabaRugi() {
  const todayStr = getTodayDateString();
  const currMonthRange = getMonthRange(getCurrentMonthString());

  const [preset, setPreset] = useState('bulan_ini'); // 'bulan_ini' | '30_hari' | 'bulan_lalu' | 'kustom'
  const [from, setFrom] = useState(currMonthRange.from);
  const [to, setTo] = useState(todayStr);
  const [dateError, setDateError] = useState('');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const applyPreset = (key) => {
    setPreset(key);
    if (key === 'bulan_ini') {
      const r = getMonthRange(getCurrentMonthString());
      setFrom(r.from);
      setTo(todayStr);
    } else if (key === '30_hari') {
      setFrom(getPastDateString(29));
      setTo(todayStr);
    } else if (key === 'bulan_lalu') {
      const prev = getMonthRange(getPreviousMonthString(getCurrentMonthString()));
      setFrom(prev.from);
      setTo(prev.to);
    }
  };

  const loadProfitLoss = async () => {
    if (from && to && from > to) {
      setDateError('Tanggal awal tidak boleh melebihi tanggal akhir.');
      return;
    }
    setDateError('');
    try {
      setLoading(true);
      setError(null);
      const res = await financeService.getProfitLoss({ from, to });
      setData(res);
    } catch (err) {
      setError(err.message || 'Gagal memuat data. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfitLoss();
  }, [from, to]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <CardSkeleton />
        <TableSkeleton rows={5} cols={3} />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadProfitLoss} />;
  }

  const laba = data?.estimasiLaba || 0;
  const isProfit = laba >= 0;
  const hasData = (data?.daysRecorded || 0) > 0;

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Period Selector */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Analitik Keuangan
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-accent/20 text-brand-dark border border-brand-accent/30">
                Fitur usulan
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800">
              Estimasi Laba Rugi
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Periode {formatDateIndo(from)} – {formatDateIndo(to)}
            </p>
          </div>

          <div className="inline-flex flex-wrap p-1 bg-brand-cream rounded-2xl gap-1 self-start">
            {[
              { id: 'bulan_ini', label: 'Bulan Ini' },
              { id: '30_hari', label: '30 Hari Terakhir' },
              { id: 'bulan_lalu', label: 'Bulan Lalu' },
              { id: 'kustom', label: 'Periode Tertentu' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  preset === p.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Range Controls */}
        <form noValidate onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-end gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Dari Tanggal
            </label>
            <input
              type="date"
              value={from}
              max={todayStr}
              onChange={(e) => {
                setPreset('kustom');
                setFrom(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-brand-light"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
              Sampai Tanggal
            </label>
            <input
              type="date"
              value={to}
              max={todayStr}
              onChange={(e) => {
                setPreset('kustom');
                setTo(e.target.value);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-brand-light"
            />
          </div>
          {dateError && (
            <p className="text-xs text-red-600 font-medium pb-2">{dateError}</p>
          )}
        </form>
      </div>

      {/* Permanent Disclaimer Banner */}
      <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
        <p className="text-xs sm:text-sm font-medium leading-relaxed">
          Estimasi hanya dari pengeluaran yang dicatat. Belum termasuk biaya tetap seperti sewa, gaji, dan lainnya. Bukan laporan keuangan resmi.
        </p>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Estimasi Pendapatan
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 tabular-nums">
            {formatRupiah(data?.totalPendapatan || 0)}
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Biaya
            </span>
            <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-red-700 tabular-nums">
            {formatRupiah(data?.totalBiaya || 0)}
          </p>
        </div>

        <div
          className={`rounded-3xl p-5 border shadow-sm ${
            isProfit
              ? 'bg-emerald-50/60 border-emerald-200'
              : 'bg-red-50/70 border-red-200'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                isProfit ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              Estimasi Laba/Rugi
            </span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                isProfit
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              {isProfit ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
            </div>
          </div>
          <p
            className={`text-2xl font-black tabular-nums ${
              isProfit ? 'text-emerald-800' : 'text-red-800'
            }`}
          >
            {formatRupiah(laba)}
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Margin Keuntungan (%)
            </span>
            <div className="w-9 h-9 rounded-xl bg-brand-cream text-brand-dark flex items-center justify-center">
              <Percent className="w-5 h-5" />
            </div>
          </div>
          <p
            className={`text-2xl font-black tabular-nums ${
              (data?.margin || 0) >= 0 ? 'text-brand-dark' : 'text-red-700'
            }`}
          >
            {(data?.margin || 0).toFixed(1)}%
          </p>
        </div>
      </div>

      {!hasData ? (
        <EmptyState
          title="Belum ada data laba rugi pada periode ini"
          description="Tidak ditemukan Catatan Harian untuk rentang tanggal yang dipilih."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Chart: Pendapatan vs Biaya per Hari */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Pendapatan vs Biaya per Hari
              </h2>
              <p className="text-xs text-slate-500">
                Perbandingan omzet harian dengan total pengeluaran yang dicatat
              </p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.dailySeries || []} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={formatRupiahCompact}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={72}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      formatRupiah(val),
                      name === 'pendapatan' ? 'Pendapatan' : 'Biaya',
                    ]}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  />
                  <Legend
                    formatter={(val) => (val === 'pendapatan' ? 'Pendapatan' : 'Biaya')}
                  />
                  <Bar dataKey="pendapatan" fill="#386438" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="biaya" fill="#DC2626" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Biaya per Kategori Table */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800">Biaya per Kategori</h2>
              <p className="text-xs text-slate-500">
                Komposisi pengeluaran tercatat berdasarkan kategori
              </p>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-slate-100">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-brand-creamLight border-b border-slate-100 text-slate-600 font-bold text-xs uppercase tracking-wider">
                    <th className="py-3 px-3.5">Kategori</th>
                    <th className="py-3 px-3.5 text-right">Nominal</th>
                    <th className="py-3 px-3.5 text-right">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.expensesByCategory || []).map((cat) => (
                    <tr key={cat.kategori} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-3.5 font-semibold text-slate-800">
                        {cat.kategori}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-bold text-slate-900 tabular-nums">
                        {formatRupiah(cat.nominal)}
                      </td>
                      <td className="py-2.5 px-3.5 text-right text-slate-500 font-semibold tabular-nums">
                        {cat.percentage.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
