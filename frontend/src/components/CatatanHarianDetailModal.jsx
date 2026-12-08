import React from 'react';
import Modal from './Modal';
import { formatRupiah } from '../utils/currency';
import { formatDateIndo, formatDateTimeIndo } from '../utils/date';
import { computeNoteMetrics } from '../utils/finance';
import {
  FileText,
  Pencil,
  Package,
  Receipt,
  Wallet,
  AlertTriangle,
  ClipboardList,
} from 'lucide-react';

const NOTED_BADGE_MAP = {
  Terjual: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Terpakai: 'bg-amber-50 text-amber-800 border-amber-200',
  Perlengkapan: 'bg-sky-50 text-sky-800 border-sky-200',
};

export default function CatatanHarianDetailModal({
  note,
  isOpen,
  onClose,
  canEdit = false,
  onEdit,
}) {
  if (!note) return null;

  const metrics = computeNoteMetrics(note);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Catatan Harian - ${formatDateIndo(note.date)}`}
      subtitle={
        note.updatedAt
          ? `Diperbarui ${formatDateTimeIndo(note.updatedAt)} oleh ${note.createdBy || 'Pengelola'}`
          : undefined
      }
      icon={FileText}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5 text-sm">
        {/* Ringkasan Roti & Keuangan */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-2xl bg-brand-creamLight border border-slate-200/70">
            <span className="text-[11px] font-bold uppercase text-slate-400 block">
              Roti Dibawa
            </span>
            <span className="text-lg font-black text-slate-900 tabular-nums">
              {metrics.rotiDibawa} pcs
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-brand-creamLight border border-slate-200/70">
            <span className="text-[11px] font-bold uppercase text-slate-400 block">
              Roti Terjual
            </span>
            <span className="text-lg font-black text-emerald-700 tabular-nums">
              {metrics.rotiTerjual} pcs
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-brand-creamLight border border-slate-200/70">
            <span className="text-[11px] font-bold uppercase text-slate-400 block">
              Sisa Roti
            </span>
            <span className="text-lg font-black text-slate-700 tabular-nums">
              {metrics.sisaRoti} pcs
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
            <span className="text-[11px] font-bold uppercase text-emerald-700 block">
              Omzet Tercatat
            </span>
            <span className="text-base font-black text-emerald-900 tabular-nums">
              {formatRupiah(metrics.omzet)}
            </span>
          </div>
        </div>

        {/* Info Selisih Barang Keluar */}
        {typeof note.selisihBarangKeluar === 'number' && (
          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between gap-2">
            <span>
              {note.selisihBarangKeluar === 0
                ? `Sesuai dengan transaksi barang keluar (${note.barangKeluarQty} pcs)`
                : `Selisih ${Math.abs(note.selisihBarangKeluar)} pcs dengan transaksi barang keluar`}
            </span>
            <span className="font-semibold text-slate-700 tabular-nums">
              Barang Keluar: {note.barangKeluarQty ?? 0} pcs
            </span>
          </div>
        )}

        {/* Stok Bahan Terhitung */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5" />
            <span>Stok Bahan Terhitung</span>
          </h4>
          {note.stokBahanTerhitung && note.stokBahanTerhitung.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {note.stokBahanTerhitung.map((row, idx) => (
                <div
                  key={`${row.nama}-${idx}`}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
                >
                  <span className="font-bold text-slate-800">{row.nama}</span>
                  <span
                    className={`font-bold tabular-nums ${
                      Number(row.sisa) === 0 ? 'text-red-600' : 'text-slate-700'
                    }`}
                  >
                    Sisa {row.sisa} dari {row.dari}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">Tidak ada data bahan terhitung.</p>
          )}
        </div>

        {/* Barang Kosong */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            <span>Barang Kosong</span>
          </h4>
          {note.barangKosong && note.barangKosong.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {note.barangKosong.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">Tidak ada barang kosong.</p>
          )}
        </div>

        {/* Noted */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Noted</span>
          </h4>
          {note.noted && note.noted.length > 0 ? (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 overflow-hidden">
              {note.noted.map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  className="flex items-center justify-between px-3 py-2 text-xs bg-white"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        NOTED_BADGE_MAP[item.type] || NOTED_BADGE_MAP.Terjual
                      }`}
                    >
                      {item.type || 'Terjual'}
                    </span>
                    <span className="font-semibold text-slate-800">{item.name}</span>
                  </div>
                  <span className="font-bold text-slate-600 tabular-nums">
                    {item.qty !== null && item.qty !== undefined ? `${item.qty} pcs` : '-'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">Tidak ada entri Noted.</p>
          )}
        </div>

        {/* Pengeluaran */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
            <Receipt className="w-3.5 h-3.5" />
            <span>Pengeluaran</span>
          </h4>
          {note.pengeluaran && note.pengeluaran.length > 0 ? (
            <div className="rounded-xl border border-slate-200/80 overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold">
                  <tr>
                    <th className="py-2 px-3 text-left">Keterangan</th>
                    <th className="py-2 px-3 text-left">Kategori</th>
                    <th className="py-2 px-3 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {note.pengeluaran.map((exp, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-3 font-medium text-slate-800">{exp.keterangan}</td>
                      <td className="py-2 px-3 text-slate-500">{exp.kategori}</td>
                      <td className="py-2 px-3 text-right font-bold text-slate-800 tabular-nums">
                        {formatRupiah(exp.nominal)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold">
                    <td colSpan={2} className="py-2 px-3 text-slate-700">
                      Total Pengeluaran
                    </td>
                    <td className="py-2 px-3 text-right text-red-700 tabular-nums">
                      {formatRupiah(metrics.totalPengeluaran)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">Tidak ada pengeluaran tercatat.</p>
          )}
        </div>

        {/* Pembayaran & Laba */}
        <div className="p-4 rounded-2xl bg-brand-creamLight border border-slate-200/80 space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5" />
            <span>Ringkasan Pembayaran & Estimasi Laba</span>
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-1">
            <div>
              <span className="text-slate-500 block">Uang Cash</span>
              <span className="font-bold text-slate-800 tabular-nums">
                {formatRupiah(metrics.uangCash)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Modal Kembalian Awal</span>
              <span className="font-bold text-slate-800 tabular-nums">
                {formatRupiah(metrics.modalKembalianAwal)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Transfer (QRIS)</span>
              <span className="font-bold text-slate-800 tabular-nums">
                {formatRupiah(metrics.transfer)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Rata-rata / Roti</span>
              <span className="font-bold text-slate-800 tabular-nums">
                {formatRupiah(metrics.rataRataPerRoti)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Estimasi Laba</span>
              <span
                className={`font-black tabular-nums ${
                  metrics.estimasiLaba >= 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {formatRupiah(metrics.estimasiLaba)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Margin</span>
              <span className="font-bold text-slate-800 tabular-nums">
                {metrics.margin.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* Catatan Bebas */}
        {note.catatan && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-700">
            <span className="font-bold text-slate-500 block mb-1 uppercase tracking-wider text-[10px]">
              Catatan Tambahan
            </span>
            <p className="leading-relaxed">{note.catatan}</p>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
          >
            Tutup
          </button>
          {canEdit && onEdit && (
            <button
              type="button"
              onClick={() => onEdit(note)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-light hover:bg-brand-lightHover text-white text-xs font-bold shadow-sm"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Ubah Catatan Ini</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
