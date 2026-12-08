import React, { useState, useEffect, useMemo } from 'react';
import { financeService } from '../services/financeService';
import { CardSkeleton, TableSkeleton } from '../components/Skeleton';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { formatRupiah, formatRupiahCompact } from '../utils/currency';
import {
  formatDateIndo,
  formatMonthYearIndo,
  getCurrentMonthString,
  getMonthRange,
  getPastDateString,
  getTodayDateString,
} from '../utils/date';
import {
  TrendingUp,
  ShoppingBag,
  Coins,
  CalendarDays,
  ArrowUpDown,
  Wallet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const PIE_COLORS = ['#386438', '#F1AE00'];

export default function KeuanganOmzet() {
  const todayStr = getTodayDateString();
  const [periodMode, setPeriodMode] = useState('Bulanan'); // 'Harian' | 'Mingguan' | 'Bulanan'
  const [selectedDate, setSelectedDate] = useState(getPastDateString(1));
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthString());
  const [dateError, setDateError] = useState('');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Sorting for product table
  const [sortBy, setSortBy] = useState('pcsSold'); // 'pcsSold' | 'percentage'
  const [sortDir, setSortDir] = useState('desc');

  const dateRange = useMemo(() => {
    if (periodMode === 'Harian') {
      return { from: selectedDate, to: selectedDate, group: 'day' };
    }
    if (periodMode === 'Mingguan') {
      const anchor = selectedDate || todayStr;
      return {
        from: getPastDateString(6, anchor),
        to: anchor,
        group: 'day',
      };
    }
    const range = getMonthRange(selectedMonth);
    return { from: range.from, to: range.to, group: 'day' };
  }, [periodMode, selectedDate, selectedMonth, todayStr]);

  const loadSummary = async () => {
    if (periodMode !== 'Bulanan' && selectedDate > todayStr) {
      setDateError('Tanggal tidak boleh melebihi hari ini.');
      return;
    }
    setDateError('');
    try {
      setLoading(true);
      setError(null);
      const res = await financeService.getSummary(dateRange);
      setData(res);
    } catch (err) {
      setError(err.message || 'Gagal memuat data. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, [dateRange.from, dateRange.to, dateRange.group]);

  const handleSort = (col) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  const sortedProducts = useMemo(() => {
    const list = [...(data?.productSales || [])];
    list.sort((a, b) => {
      const valA = Number(a[sortBy]) || 0;
      const valB = Number(b[sortBy]) || 0;
      return sortDir === 'desc' ? valB - valA : valA - valB;
    });
    return list;
  }, [data, sortBy, sortDir]);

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
        <TableSkeleton rows={6} cols={5} />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadSummary} />;
  }

  const hasData = (data?.daysRecorded || 0) > 0;
  const totalPayment = (data?.totalTunai || 0) + (data?.totalTransfer || 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Period Controls */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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
            Ringkasan Omzet Penjualan
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {periodMode === 'Bulanan'
              ? `Periode ${formatMonthYearIndo(selectedMonth)}`
              : `${formatDateIndo(dateRange.from)} – ${formatDateIndo(dateRange.to)}`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="inline-flex p-1 bg-brand-cream rounded-2xl gap-1">
            {['Harian', 'Mingguan', 'Bulanan'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPeriodMode(mode)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  periodMode === mode
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <form noValidate onSubmit={(e) => e.preventDefault()} className="flex flex-col">
            {periodMode === 'Bulanan' ? (
              <input
                type="month"
                value={selectedMonth}
                max={getCurrentMonthString()}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-brand-light"
              />
            ) : (
              <input
                type="date"
                value={selectedDate}
                max={todayStr}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-brand-light"
              />
            )}
            {dateError && (
              <span className="text-[11px] text-red-600 font-medium mt-1">{dateError}</span>
            )}
          </form>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Omzet
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Coins className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 tabular-nums">
            {formatRupiah(data?.totalOmzet || 0)}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Dari {data?.daysRecorded || 0} hari catatan harian
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Roti Terjual
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 tabular-nums">
            {data?.rotiTerjual || 0}{' '}
            <span className="text-sm font-bold text-slate-500">pcs</span>
          </p>
          <p className="text-xs text-slate-400 mt-1">Total porsi terjual tercatat</p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Rata-rata per Roti
            </span>
            <div className="w-9 h-9 rounded-xl bg-brand-cream text-brand-dark flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-brand-dark tabular-nums">
            {formatRupiah(data?.rataRataPerRoti || 0)}
          </p>
          <p className="text-xs text-slate-400 mt-1">Total omzet dibagi roti terjual</p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Rata-rata Omzet / Hari
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <CalendarDays className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 tabular-nums">
            {formatRupiah(data?.rataRataOmzetPerHari || 0)}
          </p>
          <p className="text-xs text-slate-400 mt-1">Rata-rata pada hari yang tercatat</p>
        </div>
      </div>

      {/* Charts */}
      {!hasData ? (
        <EmptyState
          title="Belum ada data omzet pada periode ini"
          description="Tidak ditemukan Catatan Harian untuk rentang tanggal yang dipilih."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Daily Omzet Bar Chart */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800">Grafik Omzet Harian</h2>
              <p className="text-xs text-slate-500">
                Pergerakan omzet berdasarkan Catatan Harian pada periode terpilih
              </p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.series || []} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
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
                    formatter={(val) => [formatRupiah(val), 'Omzet']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  />
                  <Bar dataKey="omzet" fill="#386438" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Payment Split Chart: Tunai vs Transfer (QRIS) */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Wallet className="w-5 h-5 text-brand-dark" />
                <span>Tunai vs Transfer (QRIS)</span>
              </h2>
              <p className="text-xs text-slate-500">
                Proporsi metode pembayaran pada periode terpilih
              </p>
            </div>

            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data?.paymentSplit || []}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={4}
                  >
                    {(data?.paymentSplit || []).map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatRupiah(val)} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
              {(data?.paymentSplit || []).map((entry, idx) => {
                const pct =
                  totalPayment > 0 ? ((entry.value / totalPayment) * 100).toFixed(1) : '0.0';
                return (
                  <div key={entry.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      <span className="font-semibold text-slate-700">{entry.name}</span>
                    </div>
                    <div className="font-bold text-slate-900 tabular-nums">
                      {formatRupiah(entry.value)}{' '}
                      <span className="text-slate-400 font-normal">({pct}%)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Product Sales Table */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Ringkasan Penjualan per Produk
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Dihitung dari transaksi Barang Keluar. Estimasi omzet produk ditampilkan jika harga menu diisi.
            </p>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-brand-cream text-brand-dark self-start">
            Total {data?.totalProductPcs || 0} pcs
          </span>
        </div>

        {sortedProducts.length === 0 ? (
          <EmptyState
            title="Belum ada transaksi Barang Keluar"
            description="Tidak ada data penjualan per menu pada rentang tanggal yang dipilih."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-100">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-brand-creamLight border-b border-slate-100 text-slate-600 font-bold text-xs uppercase tracking-wider">
                  <th className="py-3.5 px-4">Nama Menu</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('pcsSold')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Terjual (pcs)</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('percentage')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Kontribusi (%)</span>
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4 text-right">Estimasi Omzet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedProducts.map((item) => (
                  <tr key={item.menuItemId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{item.name}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-semibold ${
                          item.category === 'Roti Manis'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-orange-50 text-orange-800 border border-orange-200'
                        }`}
                      >
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-800 tabular-nums">
                      {item.pcsSold} pcs
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-600 tabular-nums">
                      {item.percentage.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-emerald-700 tabular-nums">
                      {item.estimasiOmzet !== null && item.estimasiOmzet !== undefined
                        ? formatRupiah(item.estimasiOmzet)
                        : '-'}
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
