import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { dailyNoteService } from '../services/dailyNoteService';
import { menuService } from '../services/menuService';
import { transactionService } from '../services/transactionService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import ConfirmDialog from '../components/ConfirmDialog';
import CatatanHarianDetailModal from '../components/CatatanHarianDetailModal';
import { CardSkeleton, TableSkeleton } from '../components/Skeleton';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import {
  FINANCE_PERMISSIONS,
  EXPENSE_CATEGORIES,
  NOTED_TYPES,
  COUNTABLE_INGREDIENT_PRESETS,
} from '../config/constants';
import { formatRupiah } from '../utils/currency';
import { computeNoteMetrics } from '../utils/finance';
import { formatDateIndo, getTodayDateString } from '../utils/date';
import {
  BookOpenCheck,
  Copy,
  Plus,
  Trash2,
  Calendar,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Pencil,
  ArrowUpRight,
  Sparkles,
  Tag,
  X,
  Info,
} from 'lucide-react';

const createEmptyForm = (dateStr) => ({
  date: dateStr,
  rotiDibawa: '',
  rotiTerjual: '',
  stokBahanTerhitung: COUNTABLE_INGREDIENT_PRESETS.map((nama) => ({
    nama,
    sisa: '',
    dari: '',
  })),
  barangKosong: [],
  noted: [{ name: '', qty: '', type: 'Terjual' }],
  pengeluaran: [{ keterangan: '', kategori: 'Operasional', nominal: '' }],
  uangCash: '',
  modalKembalianAwal: '0',
  transfer: '',
  catatan: '',
});

function hasFormContent(form) {
  if (
    form.rotiDibawa !== '' ||
    form.rotiTerjual !== '' ||
    form.uangCash !== '' ||
    (form.modalKembalianAwal !== '' && form.modalKembalianAwal !== '0') ||
    form.transfer !== '' ||
    form.catatan.trim() !== '' ||
    form.barangKosong.length > 0
  ) {
    return true;
  }
  const hasIng = form.stokBahanTerhitung.some(
    (r) => String(r.sisa).trim() !== '' || String(r.dari).trim() !== ''
  );
  const hasNoted = form.noted.some(
    (n) => n.name.trim() !== '' || String(n.qty).trim() !== ''
  );
  const hasExp = form.pengeluaran.some(
    (e) => e.keterangan.trim() !== '' || String(e.nominal).trim() !== ''
  );
  return hasIng || hasNoted || hasExp;
}

export default function CatatanHarian() {
  const { user, role } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const formSectionRef = useRef(null);

  const canEdit = FINANCE_PERMISSIONS.DAILY_NOTE_EDIT_ROLES.includes(role);
  const todayStr = getTodayDateString();

  const [notes, setNotes] = useState([]);
  const [statusData, setStatusData] = useState(null);
  const [suggestions, setSuggestions] = useState({
    expenses: [],
    notedNames: [],
    countableIngredients: COUNTABLE_INGREDIENT_PRESETS,
    barangKosongTags: [],
  });
  const [menuItems, setMenuItems] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Form state
  const [form, setForm] = useState(() => createEmptyForm(todayStr));
  const [editingDate, setEditingDate] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Copy from last note state
  const [copiedHighlight, setCopiedHighlight] = useState(false);
  const [confirmCopyOpen, setConfirmCopyOpen] = useState(false);

  // Barang Kosong tag input
  const [emptyTagInput, setEmptyTagInput] = useState('');

  // History & Detail modal state
  const [historyFilter, setHistoryFilter] = useState('semua'); // 'semua' | 'kosong' | 'tercatat'
  const [selectedDetailNote, setSelectedDetailNote] = useState(null);

  const loadAll = async () => {
    try {
      setLoading(true);
      setError(null);
      const [notesRes, statusRes, suggRes, menuRes, trxRes] = await Promise.all([
        dailyNoteService.getDailyNotes(),
        dailyNoteService.getStatus(),
        dailyNoteService.getSuggestions(),
        menuService.getMenuItems(),
        transactionService.getTransactions({ type: 'keluar', page: 1, limit: 500 }),
      ]);
      setNotes(Array.isArray(notesRes) ? notesRes : []);
      setStatusData(statusRes || null);
      if (suggRes) setSuggestions(suggRes);
      setMenuItems(Array.isArray(menuRes) ? menuRes : []);
      setTransactions(Array.isArray(trxRes?.items) ? trxRes.items : []);
    } catch (err) {
      setError(err.message || 'Gagal memuat data. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Handle ?date=YYYY-MM-DD query param
  useEffect(() => {
    const paramDate = searchParams.get('date');
    if (!loading && paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate) && canEdit) {
      const existing = notes.find((n) => n.date === paramDate);
      if (existing) {
        loadNoteIntoForm(existing);
      } else {
        setEditingDate(null);
        setForm(createEmptyForm(paramDate <= todayStr ? paramDate : todayStr));
        setFieldErrors({});
        setCopiedHighlight(false);
      }
      setSearchParams({}, { replace: true });
    }
  }, [loading, searchParams, canEdit, notes, todayStr, setSearchParams]);

  const notesByDate = useMemo(() => {
    return new Map(notes.map((n) => [n.date, n]));
  }, [notes]);

  const latestNote = useMemo(() => {
    if (notes.length === 0) return null;
    return [...notes].sort((a, b) => b.date.localeCompare(a.date))[0];
  }, [notes]);

  const existingNoteForSelectedDate = useMemo(() => {
    return notesByDate.get(form.date) || null;
  }, [notesByDate, form.date]);

  const isDuplicateNewDate =
    Boolean(existingNoteForSelectedDate) && editingDate !== form.date;

  // Menu lookup by lowercase name
  const menuByLowerName = useMemo(() => {
    const map = new Map();
    menuItems.forEach((m) => {
      map.set(m.name.trim().toLowerCase(), m);
    });
    return map;
  }, [menuItems]);

  // Expense suggestion lookup by lowercase keterangan
  const expenseSuggestionMap = useMemo(() => {
    const map = new Map();
    (suggestions.expenses || []).forEach((s) => {
      map.set(s.keterangan.trim().toLowerCase(), s);
    });
    return map;
  }, [suggestions.expenses]);

  // Noted matching breakdown
  const notedAnalysis = useMemo(() => {
    const matched = [];
    const unmatched = [];
    form.noted.forEach((row) => {
      if (row.type !== 'Terjual') return;
      const name = row.name.trim();
      if (!name) return;
      const menu = menuByLowerName.get(name.toLowerCase());
      if (menu) {
        const qtyNum = row.qty === '' || row.qty === null ? 1 : Math.max(0, Math.round(Number(row.qty) || 0));
        if (qtyNum > 0) {
          matched.push({ menuItemId: menu.id, name: menu.name, qty: qtyNum });
        }
      } else {
        unmatched.push(name);
      }
    });
    return { matched, unmatched };
  }, [form.noted, menuByLowerName]);

  // Live metrics calculation
  const liveMetrics = useMemo(() => {
    return computeNoteMetrics({
      rotiDibawa: Number(form.rotiDibawa) || 0,
      rotiTerjual: Number(form.rotiTerjual) || 0,
      pengeluaran: form.pengeluaran.map((e) => ({
        ...e,
        nominal: Number(e.nominal) || 0,
      })),
      uangCash: Number(form.uangCash) || 0,
      modalKembalianAwal: Number(form.modalKembalianAwal) || 0,
      transfer: Number(form.transfer) || 0,
    });
  }, [form]);

  // Total Barang Keluar on selected date for non-blocking comparison chip
  const dateKeluarQty = useMemo(() => {
    return transactions
      .filter((t) => t.type === 'keluar' && t.date === form.date)
      .reduce((sum, t) => sum + (Number(t.totalQty) || 0), 0);
  }, [transactions, form.date]);

  const selisihKeluar = (Number(form.rotiTerjual) || 0) - dateKeluarQty;

  const loadNoteIntoForm = (note) => {
    if (!note) return;
    setEditingDate(note.date);
    setCopiedHighlight(false);
    setFieldErrors({});
    setServerError('');
    setForm({
      date: note.date,
      rotiDibawa: String(note.rotiDibawa ?? ''),
      rotiTerjual: String(note.rotiTerjual ?? ''),
      stokBahanTerhitung:
        note.stokBahanTerhitung && note.stokBahanTerhitung.length > 0
          ? note.stokBahanTerhitung.map((r) => ({
              nama: r.nama || '',
              sisa: String(r.sisa ?? ''),
              dari: String(r.dari ?? ''),
            }))
          : [{ nama: '', sisa: '', dari: '' }],
      barangKosong: Array.isArray(note.barangKosong) ? [...note.barangKosong] : [],
      noted:
        note.noted && note.noted.length > 0
          ? note.noted.map((n) => ({
              name: n.name || '',
              qty: n.qty !== null && n.qty !== undefined ? String(n.qty) : '',
              type: n.type || 'Terjual',
            }))
          : [{ name: '', qty: '', type: 'Terjual' }],
      pengeluaran:
        note.pengeluaran && note.pengeluaran.length > 0
          ? note.pengeluaran.map((e) => ({
              keterangan: e.keterangan || '',
              kategori: e.kategori || 'Operasional',
              nominal: String(e.nominal ?? ''),
            }))
          : [{ keterangan: '', kategori: 'Operasional', nominal: '' }],
      uangCash: String(note.uangCash ?? ''),
      modalKembalianAwal: String(note.modalKembalianAwal ?? 0),
      transfer: String(note.transfer ?? ''),
      catatan: note.catatan || '',
    });
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetToNewForm = (targetDate = todayStr) => {
    setEditingDate(null);
    setCopiedHighlight(false);
    setFieldErrors({});
    setServerError('');
    setForm(createEmptyForm(targetDate));
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Feature: Salin dari catatan terakhir
  const executeCopyFromLastNote = () => {
    if (!latestNote) return;
    setConfirmCopyOpen(false);
    setForm((prev) => ({
      ...prev,
      rotiDibawa: String(latestNote.rotiDibawa ?? ''),
      rotiTerjual: '',
      stokBahanTerhitung:
        latestNote.stokBahanTerhitung && latestNote.stokBahanTerhitung.length > 0
          ? latestNote.stokBahanTerhitung.map((r) => ({
              nama: r.nama || '',
              sisa: '',
              dari: String(r.dari ?? ''),
            }))
          : [{ nama: '', sisa: '', dari: '' }],
      barangKosong: [],
      noted:
        latestNote.noted && latestNote.noted.length > 0
          ? latestNote.noted.map((n) => ({
              name: n.name || '',
              qty: '',
              type: n.type || 'Terjual',
            }))
          : [{ name: '', qty: '', type: 'Terjual' }],
      pengeluaran:
        latestNote.pengeluaran && latestNote.pengeluaran.length > 0
          ? latestNote.pengeluaran.map((e) => ({
              keterangan: e.keterangan || '',
              kategori: e.kategori || 'Operasional',
              nominal: '',
            }))
          : [{ keterangan: '', kategori: 'Operasional', nominal: '' }],
      uangCash: '',
      modalKembalianAwal: '0',
      transfer: '',
      catatan: '',
    }));
    setCopiedHighlight(true);
    setFieldErrors({});
    addToast(
      `Disalin dari catatan ${formatDateIndo(latestNote.date)}. Periksa kembali isiannya.`,
      'info',
      4500
    );
  };

  const handleCopyLastNoteClick = () => {
    if (!latestNote) {
      addToast('Belum ada catatan sebelumnya untuk disalin.', 'info');
      return;
    }
    if (hasFormContent(form)) {
      setConfirmCopyOpen(true);
    } else {
      executeCopyFromLastNote();
    }
  };

  // Tag handlers for Barang Kosong
  const addEmptyTag = (rawTag) => {
    const clean = String(rawTag || '').trim();
    if (!clean) return;
    if (!form.barangKosong.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setForm((prev) => ({ ...prev, barangKosong: [...prev.barangKosong, clean] }));
    }
    setEmptyTagInput('');
  };

  const removeEmptyTag = (tagToRemove) => {
    setForm((prev) => ({
      ...prev,
      barangKosong: prev.barangKosong.filter((t) => t !== tagToRemove),
    }));
  };

  // Validate form inline
  const validateForm = () => {
    const errors = {};

    if (!form.date) {
      errors.date = 'Tanggal wajib diisi.';
    } else if (form.date > todayStr) {
      errors.date = 'Tanggal tidak boleh melebihi hari ini.';
    } else if (isDuplicateNewDate) {
      errors.date = 'Catatan untuk tanggal ini sudah ada. Buka untuk mengubah.';
    }

    const dibawa = Number(form.rotiDibawa);
    if (form.rotiDibawa === '' || !Number.isInteger(dibawa) || dibawa < 0) {
      errors.rotiDibawa = 'Roti dibawa wajib berupa bilangan bulat 0 atau lebih.';
    }

    const terjual = Number(form.rotiTerjual);
    if (form.rotiTerjual === '' || !Number.isInteger(terjual) || terjual < 0) {
      errors.rotiTerjual = 'Roti terjual wajib berupa bilangan bulat 0 atau lebih.';
    } else if (Number.isInteger(dibawa) && terjual > dibawa) {
      errors.rotiTerjual = 'Roti terjual tidak boleh melebihi jumlah roti dibawa.';
    }

    // Stok Bahan Terhitung validation
    const ingErrors = {};
    form.stokBahanTerhitung.forEach((row, idx) => {
      const hasAny =
        row.nama.trim() !== '' ||
        String(row.sisa).trim() !== '' ||
        String(row.dari).trim() !== '';
      if (!hasAny) return;
      if (!row.nama.trim()) {
        ingErrors[idx] = 'Nama bahan wajib diisi.';
        return;
      }
      const dari = Number(row.dari);
      const sisa = Number(row.sisa);
      if (row.dari === '' || !Number.isFinite(dari) || dari < 0) {
        ingErrors[idx] = 'Jumlah awal ("Dari") wajib diisi (>= 0).';
        return;
      }
      if (row.sisa === '' || !Number.isFinite(sisa) || sisa < 0) {
        ingErrors[idx] = 'Jumlah sisa wajib diisi (>= 0).';
        return;
      }
      if (sisa > dari) {
        ingErrors[idx] = 'Sisa tidak boleh melebihi jumlah awal ("Dari").';
      }
    });
    if (Object.keys(ingErrors).length > 0) errors.stokBahan = ingErrors;

    // Noted validation (qty opsional, tapi jika diisi harus integer >= 0; tidak wajib sama dengan Roti Terjual)
    const notedErrors = {};
    form.noted.forEach((row, idx) => {
      const hasQty = String(row.qty).trim() !== '';
      if (hasQty && !row.name.trim()) {
        notedErrors[idx] = 'Nama item Noted wajib diisi jika jumlah diisi.';
        return;
      }
      if (hasQty) {
        const q = Number(row.qty);
        if (!Number.isInteger(q) || q < 0) {
          notedErrors[idx] = 'Jumlah harus bilangan bulat 0 atau lebih.';
        }
      }
    });
    if (Object.keys(notedErrors).length > 0) errors.noted = notedErrors;

    // Pengeluaran validation
    const expErrors = {};
    form.pengeluaran.forEach((row, idx) => {
      const hasKet = row.keterangan.trim() !== '';
      const hasNom = String(row.nominal).trim() !== '';
      if (!hasKet && !hasNom) return;
      if (!hasKet) {
        expErrors[idx] = 'Keterangan pengeluaran wajib diisi.';
        return;
      }
      const nom = Number(row.nominal);
      if (!hasNom || !Number.isInteger(nom) || nom < 0) {
        expErrors[idx] = 'Nominal wajib berupa rupiah bulat (>= 0).';
      }
    });
    if (Object.keys(expErrors).length > 0) errors.pengeluaran = expErrors;

    // Pembayaran validation
    const cash = Number(form.uangCash);
    if (form.uangCash === '' || !Number.isInteger(cash) || cash < 0) {
      errors.uangCash = 'Uang cash wajib berupa rupiah bulat (>= 0).';
    }
    const modalVal = form.modalKembalianAwal === '' ? 0 : Number(form.modalKembalianAwal);
    if (!Number.isInteger(modalVal) || modalVal < 0) {
      errors.modalKembalianAwal = 'Modal kembalian awal harus berupa rupiah bulat (>= 0).';
    }
    const tfVal = form.transfer === '' ? 0 : Number(form.transfer);
    if (!Number.isInteger(tfVal) || tfVal < 0) {
      errors.transfer = 'Transfer (QRIS) harus berupa rupiah bulat (>= 0).';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validateForm()) {
      addToast('Mohon periksa kembali kolom yang masih belum valid.', 'error');
      return;
    }

    const payload = {
      date: form.date,
      rotiDibawa: Number(form.rotiDibawa) || 0,
      rotiTerjual: Number(form.rotiTerjual) || 0,
      stokBahanTerhitung: form.stokBahanTerhitung
        .filter((r) => r.nama.trim())
        .map((r) => ({
          nama: r.nama.trim(),
          sisa: Number(r.sisa) || 0,
          dari: Number(r.dari) || 0,
        })),
      barangKosong: form.barangKosong,
      noted: form.noted
        .filter((n) => n.name.trim())
        .map((n) => ({
          name: n.name.trim(),
          qty: String(n.qty).trim() !== '' ? Number(n.qty) : null,
          type: n.type || 'Terjual',
        })),
      pengeluaran: form.pengeluaran
        .filter((ex) => ex.keterangan.trim())
        .map((ex) => ({
          keterangan: ex.keterangan.trim(),
          kategori: ex.kategori || 'Lainnya',
          nominal: Number(ex.nominal) || 0,
        })),
      uangCash: Number(form.uangCash) || 0,
      modalKembalianAwal:
        form.modalKembalianAwal === '' ? 0 : Number(form.modalKembalianAwal) || 0,
      transfer: form.transfer === '' ? 0 : Number(form.transfer) || 0,
      catatan: form.catatan.trim(),
      createdBy: user?.name || 'Pengelola',
    };

    try {
      setIsSaving(true);
      if (editingDate) {
        await dailyNoteService.updateDailyNote(editingDate, payload);
        addToast(`Catatan tanggal ${formatDateIndo(editingDate)} berhasil diperbarui!`, 'success');
      } else {
        await dailyNoteService.createDailyNote(payload);
        addToast(`Catatan harian ${formatDateIndo(payload.date)} berhasil disimpan!`, 'success');
      }
      setEditingDate(null);
      setCopiedHighlight(false);
      await loadAll();
      setForm(createEmptyForm(todayStr));
    } catch (err) {
      setServerError(err.message || 'Transaksi gagal disimpan. Silakan coba lagi.');
    } finally {
      setIsSaving(false);
    }
  };

  // Navigate to Catat Transaksi pre-filled from Noted (hanya jenis === "Terjual" & cocok menu)
  const handleCreateTransactionFromNoted = () => {
    if (notedAnalysis.matched.length === 0) {
      addToast(
        'Belum ada baris Noted berjenis "Terjual" yang cocok dengan daftar menu.',
        'info'
      );
      return;
    }
    const aggregated = {};
    notedAnalysis.matched.forEach((m) => {
      aggregated[m.menuItemId] = (aggregated[m.menuItemId] || 0) + m.qty;
    });
    navigate('/catat-transaksi', {
      state: {
        prefillKeluar: {
          date: form.date || todayStr,
          quantities: aggregated,
          source: 'noted',
        },
      },
    });
  };

  // Combine 30-day completeness rows with older notes for the history list
  const historyRows = useMemo(() => {
    const last30Days = statusData?.days || [];
    const last30Set = new Set(last30Days.map((d) => d.date));

    // Recent 30 days (newest first, including missing dates)
    const recentRows = [...last30Days]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((d) => {
        const note = notesByDate.get(d.date) || null;
        return {
          date: d.date,
          hasNote: Boolean(note),
          note,
          inLast30: true,
        };
      });

    // Older recorded notes (>30 days ago)
    const olderRows = notes
      .filter((n) => !last30Set.has(n.date))
      .map((n) => ({
        date: n.date,
        hasNote: true,
        note: n,
        inLast30: false,
      }));

    const combined = [...recentRows, ...olderRows].sort((a, b) =>
      b.date.localeCompare(a.date)
    );

    if (historyFilter === 'kosong') {
      return combined.filter((r) => !r.hasNote);
    }
    if (historyFilter === 'tercatat') {
      return combined.filter((r) => r.hasNote);
    }
    return combined;
  }, [statusData, notes, notesByDate, historyFilter]);

  if (loading) {
    return (
      <div className="space-y-6">
        <CardSkeleton />
        <TableSkeleton rows={6} cols={5} />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadAll} />;
  }

  const copiedRingClass = copiedHighlight
    ? 'ring-2 ring-amber-300 bg-amber-50/40'
    : '';

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Operasional Tutup Toko
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-accent/20 text-brand-dark border border-brand-accent/30">
              Fitur usulan
            </span>
            {!canEdit && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                View-Only
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 flex items-center gap-2.5">
            <BookOpenCheck className="w-7 h-7 text-brand-dark" />
            <span>Catatan Harian</span>
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {canEdit
              ? 'Rekap penjualan roti, pemakaian bahan terhitung, pengeluaran belanja, dan uang kas harian'
              : 'Daftar riwayat & rincian catatan tutup toko harian gerai'}
          </p>
        </div>

        {/* Completeness Badge */}
        {statusData && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-brand-creamLight border border-slate-200/80">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Kelengkapan 30 Hari
              </span>
              <span className="text-lg font-black text-slate-800 tabular-nums">
                {statusData.recordedCount} dari {statusData.totalDays} hari
              </span>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                statusData.todayHasNote
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {statusData.todayHasNote ? 'Hari ini terisi' : 'Hari ini belum diisi'}
            </span>
          </div>
        )}
      </div>

      {/* FORM SECTION (Editor Only) */}
      {canEdit && (
        <div
          ref={formSectionRef}
          className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                {editingDate
                  ? `Ubah Catatan (${formatDateIndo(editingDate)})`
                  : 'Isi Catatan Harian Baru'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Semua nominal dalam Rupiah bulat. Kolom bertanda * wajib diisi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {editingDate && (
                <button
                  type="button"
                  onClick={() => resetToNewForm(todayStr)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-600"
                >
                  Batal Ubah
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyLastNoteClick}
                disabled={!latestNote}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition-all disabled:opacity-50"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Salin dari catatan terakhir</span>
              </button>
            </div>
          </div>

          {serverError && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-300 text-red-900 text-sm flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
              <div>
                <p className="font-bold">Gagal Menyimpan Catatan</p>
                <p className="mt-0.5">{serverError}</p>
              </div>
            </div>
          )}

          {/* Datalists for native autocomplete */}
          <datalist id="datalist-countable-ingredients">
            {suggestions.countableIngredients.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <datalist id="datalist-noted-names">
            {suggestions.notedNames.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <datalist id="datalist-expense-desc">
            {(suggestions.expenses || []).map((exp) => (
              <option key={exp.keterangan} value={exp.keterangan} />
            ))}
          </datalist>

          <form onSubmit={handleSubmit} noValidate className="space-y-7">
            {/* 1. Tanggal & Ringkasan Roti */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Tanggal <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={form.date}
                    max={todayStr}
                    disabled={Boolean(editingDate)}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, date: e.target.value }));
                      setFieldErrors((prev) => ({ ...prev, date: undefined }));
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-light disabled:bg-slate-100 ${
                      fieldErrors.date ? 'border-red-400 bg-red-50/30' : 'border-slate-200 bg-slate-50/50'
                    }`}
                  />
                </div>
                {fieldErrors.date && (
                  <p className="text-xs text-red-600 font-medium mt-1">{fieldErrors.date}</p>
                )}
                {isDuplicateNewDate && (
                  <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
                    <p className="font-semibold">
                      Catatan untuk tanggal ini sudah ada. Buka untuk mengubah.
                    </p>
                    <button
                      type="button"
                      onClick={() => loadNoteIntoForm(existingNoteForSelectedDate)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px]"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Buka untuk Mengubah</span>
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Roti Dibawa (pcs) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.rotiDibawa}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, rotiDibawa: e.target.value }));
                    setFieldErrors((prev) => ({ ...prev, rotiDibawa: undefined }));
                  }}
                  placeholder="Contoh: 120"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-light ${copiedRingClass} ${
                    fieldErrors.rotiDibawa ? 'border-red-400 bg-red-50/30' : 'border-slate-200'
                  }`}
                />
                {fieldErrors.rotiDibawa && (
                  <p className="text-xs text-red-600 font-medium mt-1">{fieldErrors.rotiDibawa}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Roti Terjual (pcs) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.rotiTerjual}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, rotiTerjual: e.target.value }));
                    setFieldErrors((prev) => ({ ...prev, rotiTerjual: undefined }));
                  }}
                  placeholder="Contoh: 104"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-light ${
                    fieldErrors.rotiTerjual ? 'border-red-400 bg-red-50/30' : 'border-slate-200'
                  }`}
                />
                {fieldErrors.rotiTerjual && (
                  <p className="text-xs text-red-600 font-medium mt-1">{fieldErrors.rotiTerjual}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Sisa Roti (Otomatis)
                </label>
                <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-black text-slate-800 tabular-nums">
                  {liveMetrics.sisaRoti} pcs
                </div>
              </div>
            </div>

            {/* Non-blocking info chip comparing Roti Terjual vs Barang Keluar */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                  selisihKeluar === 0
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-900 border-amber-200'
                }`}
              >
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {selisihKeluar === 0
                    ? `Sesuai dengan transaksi barang keluar (${dateKeluarQty} pcs)`
                    : `Selisih ${Math.abs(selisihKeluar)} pcs dengan transaksi barang keluar (Catatan: ${
                        Number(form.rotiTerjual) || 0
                      } pcs vs Barang Keluar: ${dateKeluarQty} pcs)`}
                </span>
              </div>
            </div>

            {/* 2. Stok Bahan Terhitung */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Stok Bahan Terhitung</h3>
                  <p className="text-xs text-slate-500">
                    Catat sisa bahan baku terhitung dibandingkan jumlah awal (Dari).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      stokBahanTerhitung: [
                        ...prev.stokBahanTerhitung,
                        { nama: '', sisa: '', dari: '' },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-cream hover:bg-brand-light/20 text-brand-dark text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Bahan</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {form.stokBahanTerhitung.map((row, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-12 sm:col-span-5">
                        <input
                          type="text"
                          list="datalist-countable-ingredients"
                          value={row.nama}
                          onChange={(e) => {
                            const val = e.target.value;
                            setForm((prev) => {
                              const next = [...prev.stokBahanTerhitung];
                              next[idx] = { ...next[idx], nama: val };
                              return { ...prev, stokBahanTerhitung: next };
                            });
                          }}
                          placeholder="Nama bahan (mis. Beef, Sosis)"
                          className={`w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-light ${copiedRingClass}`}
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-3">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={row.sisa}
                          onChange={(e) => {
                            const val = e.target.value;
                            setForm((prev) => {
                              const next = [...prev.stokBahanTerhitung];
                              next[idx] = { ...next[idx], sisa: val };
                              return { ...prev, stokBahanTerhitung: next };
                            });
                          }}
                          placeholder="Sisa"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-light"
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-3">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={row.dari}
                          onChange={(e) => {
                            const val = e.target.value;
                            setForm((prev) => {
                              const next = [...prev.stokBahanTerhitung];
                              next[idx] = { ...next[idx], dari: val };
                              return { ...prev, stokBahanTerhitung: next };
                            });
                          }}
                          placeholder="Dari"
                          className={`w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-light ${copiedRingClass}`}
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              stokBahanTerhitung:
                                prev.stokBahanTerhitung.length > 1
                                  ? prev.stokBahanTerhitung.filter((_, i) => i !== idx)
                                  : [{ nama: '', sisa: '', dari: '' }],
                            }))
                          }
                          className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50"
                          title="Hapus baris"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {fieldErrors.stokBahan?.[idx] && (
                      <p className="text-xs text-red-600 font-medium">
                        {fieldErrors.stokBahan[idx]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Barang Kosong (Tag Input) */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Barang Kosong</h3>
                <p className="text-xs text-slate-500">
                  Tambahkan barang/bahan yang habis saat tutup toko (tekan Enter atau klik Tambah).
                </p>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={emptyTagInput}
                  onChange={(e) => setEmptyTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addEmptyTag(emptyTagInput);
                    }
                  }}
                  placeholder="Contoh: Nutella, Plastik Cup"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-light"
                />
                <button
                  type="button"
                  onClick={() => addEmptyTag(emptyTagInput)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                >
                  Tambah
                </button>
              </div>

              {/* Selected tags */}
              {form.barangKosong.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {form.barangKosong.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200"
                    >
                      <Tag className="w-3 h-3" />
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeEmptyTag(tag)}
                        className="hover:text-red-900"
                        aria-label={`Hapus ${tag}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Suggested tags */}
              {suggestions.barangKosongTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-slate-400 font-semibold mr-1">Sering kosong:</span>
                  {suggestions.barangKosongTags
                    .filter((t) => !form.barangKosong.includes(t))
                    .slice(0, 6)
                    .map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => addEmptyTag(tag)}
                        className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-brand-cream text-slate-600 hover:text-brand-dark font-medium transition-colors"
                      >
                        + {tag}
                      </button>
                    ))}
                </div>
              )}
            </div>

            {/* 4. Noted */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Noted</h3>
                  <p className="text-xs text-slate-500">
                    Catatan bebas varian terjual, bahan terpakai, atau perlengkapan. Total Noted tidak harus sama dengan Roti Terjual.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      noted: [...prev.noted, { name: '', qty: '', type: 'Terjual' }],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-cream hover:bg-brand-light/20 text-brand-dark text-xs font-bold self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Baris Noted</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {form.noted.map((row, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-12 sm:col-span-5">
                        <input
                          type="text"
                          list="datalist-noted-names"
                          value={row.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setForm((prev) => {
                              const next = [...prev.noted];
                              next[idx] = { ...next[idx], name: val };
                              return { ...prev, noted: next };
                            });
                          }}
                          placeholder="Nama menu / catatan (mis. Coklat Crunchy)"
                          className={`w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-light ${copiedRingClass}`}
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-3">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={row.qty}
                          onChange={(e) => {
                            const val = e.target.value;
                            setForm((prev) => {
                              const next = [...prev.noted];
                              next[idx] = { ...next[idx], qty: val };
                              return { ...prev, noted: next };
                            });
                          }}
                          placeholder="Jumlah (opsional)"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-light"
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-3">
                        <select
                          value={row.type}
                          onChange={(e) => {
                            const val = e.target.value;
                            setForm((prev) => {
                              const next = [...prev.noted];
                              next[idx] = { ...next[idx], type: val };
                              return { ...prev, noted: next };
                            });
                          }}
                          className={`w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-brand-light ${copiedRingClass}`}
                        >
                          {NOTED_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-2 sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              noted:
                                prev.noted.length > 1
                                  ? prev.noted.filter((_, i) => i !== idx)
                                  : [{ name: '', qty: '', type: 'Terjual' }],
                            }))
                          }
                          className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50"
                          title="Hapus baris"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {fieldErrors.noted?.[idx] && (
                      <p className="text-xs text-red-600 font-medium">
                        {fieldErrors.noted[idx]}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCreateTransactionFromNoted}
                  disabled={notedAnalysis.matched.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-dark hover:bg-brand-darkHover disabled:opacity-40 text-white text-xs font-bold transition-all self-start"
                >
                  <ArrowUpRight className="w-4 h-4 text-brand-light" />
                  <span>Buat transaksi Barang Keluar dari Noted</span>
                </button>

                {notedAnalysis.unmatched.length > 0 && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                    Belum cocok dengan menu: <strong>{notedAnalysis.unmatched.join(', ')}</strong>
                  </p>
                )}
              </div>
            </div>

            {/* 5. Pengeluaran */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Pengeluaran / Belanja Harian</h3>
                  <p className="text-xs text-slate-500">
                    Catat pengeluaran operasional harian (pilih saran untuk mengisi nominal terakhir).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      pengeluaran: [
                        ...prev.pengeluaran,
                        { keterangan: '', kategori: 'Operasional', nominal: '' },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-cream hover:bg-brand-light/20 text-brand-dark text-xs font-bold self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Pengeluaran</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {form.pengeluaran.map((row, idx) => {
                  const matchedSugg = expenseSuggestionMap.get(
                    row.keterangan.trim().toLowerCase()
                  );
                  return (
                    <div key={idx} className="space-y-1.5">
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-12 sm:col-span-5">
                          <input
                            type="text"
                            list="datalist-expense-desc"
                            value={row.keterangan}
                            onChange={(e) => {
                              const val = e.target.value;
                              const sugg = expenseSuggestionMap.get(val.trim().toLowerCase());
                              setForm((prev) => {
                                const next = [...prev.pengeluaran];
                                next[idx] = {
                                  ...next[idx],
                                  keterangan: val,
                                  kategori: sugg?.lastKategori || next[idx].kategori,
                                };
                                return { ...prev, pengeluaran: next };
                              });
                            }}
                            placeholder="Keterangan (mis. Es Batu Kristal)"
                            className={`w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-light ${copiedRingClass}`}
                          />
                        </div>
                        <div className="col-span-5 sm:col-span-3">
                          <select
                            value={row.kategori}
                            onChange={(e) => {
                              const val = e.target.value;
                              setForm((prev) => {
                                const next = [...prev.pengeluaran];
                                next[idx] = { ...next[idx], kategori: val };
                                return { ...prev, pengeluaran: next };
                              });
                            }}
                            className={`w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-brand-light ${copiedRingClass}`}
                          >
                            {EXPENSE_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-5 sm:col-span-3 relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                            Rp
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={row.nominal}
                            onChange={(e) => {
                              const val = e.target.value;
                              setForm((prev) => {
                                const next = [...prev.pengeluaran];
                                next[idx] = { ...next[idx], nominal: val };
                                return { ...prev, pengeluaran: next };
                              });
                            }}
                            placeholder="0"
                            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-light"
                          />
                        </div>
                        <div className="col-span-2 sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                pengeluaran:
                                  prev.pengeluaran.length > 1
                                    ? prev.pengeluaran.filter((_, i) => i !== idx)
                                    : [{ keterangan: '', kategori: 'Operasional', nominal: '' }],
                              }))
                            }
                            className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50"
                            title="Hapus baris"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {matchedSugg && matchedSugg.lastNominal > 0 && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => {
                                const next = [...prev.pengeluaran];
                                next[idx] = {
                                  ...next[idx],
                                  nominal: String(matchedSugg.lastNominal),
                                  kategori: matchedSugg.lastKategori || next[idx].kategori,
                                };
                                return { ...prev, pengeluaran: next };
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-brand-cream hover:bg-brand-light/25 text-brand-dark text-[11px] font-bold border border-brand-accent/30 transition-colors"
                          >
                            <Sparkles className="w-3 h-3 text-brand-accent" />
                            <span>Biasanya {formatRupiah(matchedSugg.lastNominal)}</span>
                          </button>
                        </div>
                      )}

                      {fieldErrors.pengeluaran?.[idx] && (
                        <p className="text-xs text-red-600 font-medium">
                          {fieldErrors.pengeluaran[idx]}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <div className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700">
                  Total Pengeluaran:{' '}
                  <span className="text-red-700 tabular-nums ml-1">
                    {formatRupiah(liveMetrics.totalPengeluaran)}
                  </span>
                </div>
              </div>
            </div>

            {/* 6. Pembayaran */}
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-800">Pembayaran</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Uang Cash (Rp) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      Rp
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.uangCash}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, uangCash: e.target.value }));
                        setFieldErrors((prev) => ({ ...prev, uangCash: undefined }));
                      }}
                      placeholder="Contoh: 1025000"
                      className={`w-full pl-9 pr-3.5 py-2.5 rounded-xl border text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-light ${
                        fieldErrors.uangCash ? 'border-red-400 bg-red-50/30' : 'border-slate-200'
                      }`}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                    Uang cash = tunai yang tersisa setelah belanja (termasuk uang untuk kembalian)
                  </p>
                  {fieldErrors.uangCash && (
                    <p className="text-xs text-red-600 font-medium mt-1">
                      {fieldErrors.uangCash}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Modal Kembalian Awal (Opsional)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      Rp
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.modalKembalianAwal}
                      onChange={(e) => {
                        setForm((prev) => ({
                          ...prev,
                          modalKembalianAwal: e.target.value,
                        }));
                        setFieldErrors((prev) => ({
                          ...prev,
                          modalKembalianAwal: undefined,
                        }));
                      }}
                      placeholder="0"
                      className={`w-full pl-9 pr-3.5 py-2.5 rounded-xl border text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-light ${
                        fieldErrors.modalKembalianAwal
                          ? 'border-red-400 bg-red-50/30'
                          : 'border-slate-200'
                      }`}
                    />
                  </div>
                  {fieldErrors.modalKembalianAwal && (
                    <p className="text-xs text-red-600 font-medium mt-1">
                      {fieldErrors.modalKembalianAwal}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Transfer (QRIS) (Rp)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      Rp
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.transfer}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, transfer: e.target.value }));
                        setFieldErrors((prev) => ({ ...prev, transfer: undefined }));
                      }}
                      placeholder="0"
                      className={`w-full pl-9 pr-3.5 py-2.5 rounded-xl border text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-light ${
                        fieldErrors.transfer ? 'border-red-400 bg-red-50/30' : 'border-slate-200'
                      }`}
                    />
                  </div>
                  {fieldErrors.transfer && (
                    <p className="text-xs text-red-600 font-medium mt-1">
                      {fieldErrors.transfer}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* 7. Catatan & Live Summary Box */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows="3"
                  value={form.catatan}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, catatan: e.target.value }))
                  }
                  placeholder="Contoh: Kondisi keramaian, catatan kendala gerai, atau pesan untuk shift berikutnya..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-light"
                />
              </div>

              <div className="p-5 rounded-2xl bg-brand-creamLight border border-slate-200/80 flex flex-col justify-between space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Ringkasan Hitungan Otomatis
                </span>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-xs text-slate-500 block">Omzet</span>
                    <span className="text-2xl font-black text-brand-dark tabular-nums">
                      {formatRupiah(liveMetrics.omzet)}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Rata-rata per Roti</span>
                    <span className="text-xl font-extrabold text-slate-800 tabular-nums">
                      {formatRupiah(liveMetrics.rataRataPerRoti)}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">
                  Rumus: (Uang Cash - Modal Kembalian) + Transfer (QRIS) + Total Pengeluaran
                </p>
              </div>
            </div>

            {/* Submit */}
            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-light hover:bg-brand-lightHover disabled:opacity-50 text-white text-sm font-bold shadow-md transition-all active:scale-95"
              >
                {isSaving ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>{editingDate ? 'Simpan Perubahan Catatan' : 'Simpan Catatan Harian'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* HISTORY LIST & 30-DAY COMPLETENESS */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Riwayat & Kelengkapan 30 Hari Terakhir
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Tanggal yang belum tercatat dalam 30 hari terakhir ditandai agar mudah dilengkapi.
            </p>
          </div>

          <div className="inline-flex p-1 bg-brand-cream rounded-2xl gap-1 self-start">
            {[
              { id: 'semua', label: 'Semua' },
              { id: 'kosong', label: 'Belum Ada Catatan' },
              { id: 'tercatat', label: 'Sudah Dicatat' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setHistoryFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  historyFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {historyRows.length === 0 ? (
          <EmptyState
            title="Belum ada catatan harian"
            description="Tidak ada catatan yang cocok dengan filter yang dipilih."
            action={
              historyFilter !== 'semua' ? (
                <button
                  type="button"
                  onClick={() => setHistoryFilter('semua')}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700"
                >
                  Tampilkan Semua
                </button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-100">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="bg-brand-creamLight border-b border-slate-100 text-slate-600 font-bold text-xs uppercase tracking-wider">
                  <th className="py-3.5 px-4">Tanggal</th>
                  <th className="py-3.5 px-4 text-right">Roti Terjual</th>
                  <th className="py-3.5 px-4 text-right">Omzet</th>
                  <th className="py-3.5 px-4 text-right">Pengeluaran</th>
                  <th className="py-3.5 px-4 text-right">Estimasi Laba</th>
                  <th className="py-3.5 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historyRows.map((row) => {
                  if (!row.hasNote) {
                    return (
                      <tr key={row.date} className="bg-amber-50/60 hover:bg-amber-50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
                            <div>
                              <span className="font-bold text-slate-800 block text-xs sm:text-sm">
                                {formatDateIndo(row.date)}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800">
                                <AlertCircle className="w-3 h-3" />
                                Belum ada catatan
                              </span>
                            </div>
                          </div>
                        </td>
                        <td colSpan={4} className="py-3 px-4 text-xs text-amber-800 italic">
                          Data tutup toko pada tanggal ini belum dilengkapi.
                        </td>
                        <td className="py-3 px-4 text-center">
                          {canEdit ? (
                            <button
                              type="button"
                              onClick={() => resetToNewForm(row.date)}
                              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors whitespace-nowrap"
                            >
                              Isi tanggal ini
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  }

                  const note = row.note;
                  return (
                    <tr key={note.date} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block text-xs sm:text-sm">
                          {formatDateIndo(note.date)}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {note.createdBy || 'Pengelola'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-800 tabular-nums text-xs sm:text-sm">
                        {note.rotiTerjual} <span className="text-xs font-normal text-slate-500">pcs</span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums text-xs sm:text-sm">
                        {formatRupiah(note.omzet)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-red-700 tabular-nums text-xs sm:text-sm">
                        {formatRupiah(note.totalPengeluaran)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-black tabular-nums text-xs sm:text-sm ${
                          note.estimasiLaba >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {formatRupiah(note.estimasiLaba)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedDetailNote(note)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-brand-dark hover:bg-brand-cream transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => loadNoteIntoForm(note)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-brand-dark hover:bg-brand-cream transition-colors"
                              title="Ubah Catatan"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <CatatanHarianDetailModal
        note={selectedDetailNote}
        isOpen={Boolean(selectedDetailNote)}
        onClose={() => setSelectedDetailNote(null)}
        canEdit={canEdit}
        onEdit={(noteToEdit) => {
          setSelectedDetailNote(null);
          loadNoteIntoForm(noteToEdit);
        }}
      />

      {/* Confirm Salin dari Catatan Terakhir */}
      <ConfirmDialog
        isOpen={confirmCopyOpen}
        onClose={() => setConfirmCopyOpen(false)}
        onConfirm={executeCopyFromLastNote}
        title="Salin dari Catatan Terakhir?"
        message={`Sebagian kolom sudah terisi. Menyalin struktur dari catatan ${
          latestNote ? formatDateIndo(latestNote.date) : 'terakhir'
        } akan mengganti daftar bahan, pengeluaran, Noted, dan Roti Dibawa saat ini.`}
        confirmText="Salin Sekarang"
        cancelText="Batal"
      />
    </div>
  );
}
