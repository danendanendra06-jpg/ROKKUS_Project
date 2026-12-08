import React, { useState, useEffect } from 'react';
import { financeService } from '../services/financeService';
import { CardSkeleton, TableSkeleton } from '../components/Skeleton';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { formatRupiah } from '../utils/currency';
import {
  formatDateIndo,
  getCurrentMonthString,
  getMonthRange,
  getTodayDateString,
} from '../utils/date';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Search,
  ChevronLeft,
  ChevronRight,
  CreditCard,
} from 'lucide-react';

export default function KeuanganArusKas() {
  const todayStr = getTodayDateString();
  const defaultRange = getMonthRange(getCurrentMonthString());

  const [from, setFrom] = useState(defaultRange.from);
  const [to, setTo] = useState(todayStr);
  const [typeFilter, setTypeFilter] = useState('Semua'); // 'Semua' | 'Pemasukan' | 'Pengeluaran'
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [dateError, setDateError] = useState('');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadCashflow = async () => {
    if (from && to && from > to) {
      setDateError('Tanggal awal tidak boleh melebihi tanggal akhir.');
      return;
    }
    setDateError('');
    try {
      setLoading(true);
      setError(null);
      const res = await financeService.getCashflow({
        from,
        to,
        type: typeFilter,
        q: searchQuery,
        page,
        limit: 10,
      });
      setData(res);
    } catch (err) {
      setError(err.message || 'Gagal memuat data. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCashflow();
  }, [from, to, typeFilter, searchQuery, page]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <TableSkeleton rows={8} cols={6} />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadCashflow} />;
  }

  const summary = data?.summary || {};
  const items = data?.items || [];
  const totalPages = data?.totalPages || 1;
  const saldo = summary.saldoTercatat || 0;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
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
            Pemasukan dan Pengeluaran
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Rincian arus kas masuk (Tunai & Transfer QRIS) serta pengeluaran operasional gerai
          </p>
        </div>

        {/* Date Filter */}
        <form noValidate onSubmit={(e) => e.preventDefault()} className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                Dari Tanggal
              </label>
              <input
                type="date"
                value={from}
                max={todayStr}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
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
                  setTo(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-brand-light"
              />
            </div>
          </div>
          {dateError && (
            <p className="text-xs text-red-600 font-medium mt-1">{dateError}</p>
          )}
        </form>
      </div>

      {/* 4 Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Pemasukan
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-700 tabular-nums">
            {formatRupiah(summary.totalPemasukan || 0)}
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Pengeluaran
            </span>
            <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-red-700 tabular-nums">
            {formatRupiah(summary.totalPengeluaran || 0)}
          </p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Saldo Tercatat
            </span>
            <div className="w-9 h-9 rounded-xl bg-brand-cream text-brand-dark flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p
            className={`text-2xl font-black tabular-nums ${
              saldo >= 0 ? 'text-slate-900' : 'text-red-700'
            }`}
          >
            {formatRupiah(saldo)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Pemasukan - Pengeluaran</p>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Tunai vs Transfer (QRIS)
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Tunai:</span>
              <span className="font-bold text-slate-800 tabular-nums">
                {formatRupiah(summary.totalTunai || 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Transfer (QRIS):</span>
              <span className="font-bold text-slate-800 tabular-nums">
                {formatRupiah(summary.totalTransfer || 0)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="inline-flex p-1 bg-brand-cream rounded-2xl gap-1 self-start">
            {['Semua', 'Pemasukan', 'Pengeluaran'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTypeFilter(t);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  typeFilter === t
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Cari keterangan atau kategori..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-brand-light"
            />
          </div>
        </div>

        {items.length === 0 ? (
          <EmptyState
            title="Belum ada transaksi arus kas"
            description="Tidak ada data pemasukan atau pengeluaran yang cocok dengan filter."
            action={
              (typeFilter !== 'Semua' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setTypeFilter('Semua');
                    setSearchQuery('');
                    setPage(1);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700"
                >
                  Reset Filter
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto rounded-2xl border border-slate-100">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-brand-creamLight border-b border-slate-100 text-slate-600 font-bold text-xs uppercase tracking-wider">
                    <th className="py-3.5 px-4">Tanggal</th>
                    <th className="py-3.5 px-4">Jenis</th>
                    <th className="py-3.5 px-4">Keterangan</th>
                    <th className="py-3.5 px-4">Kategori</th>
                    <th className="py-3.5 px-4">Metode</th>
                    <th className="py-3.5 px-4 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap text-xs">
                        {formatDateIndo(row.date)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            row.type === 'Pemasukan'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          {row.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-800 font-medium text-xs sm:text-sm">
                        {row.keterangan}
                      </td>
                      <td className="py-3 px-4 text-slate-600 text-xs">{row.kategori}</td>
                      <td className="py-3 px-4 text-slate-600 text-xs font-semibold whitespace-nowrap">
                        {row.metode}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-black tabular-nums text-xs sm:text-sm whitespace-nowrap ${
                          row.type === 'Pemasukan' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {row.type === 'Pemasukan' ? '+' : '-'}
                        {formatRupiah(row.nominal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
              <span>
                Halaman <strong>{page}</strong> dari <strong>{totalPages}</strong> ({data?.total || 0} entri)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 font-bold text-slate-700"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 font-bold text-slate-700"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
