import { CASH_IS_NET_OF_EXPENSES } from '../config/constants';

/**
 * Hitung total nominal pengeluaran dari daftar item pengeluaran.
 */
export function calculateTotalExpenses(pengeluaran = []) {
  if (!Array.isArray(pengeluaran)) return 0;
  return pengeluaran.reduce((sum, item) => {
    const val = Number(item?.nominal ?? 0);
    return sum + (Number.isFinite(val) && val > 0 ? val : 0);
  }, 0);
}

/**
 * Hitung omzet harian berdasarkan aturan kas gerai:
 * Ketika CASH_IS_NET_OF_EXPENSES = true:
 *   omzet = (uangCash - modalKembalianAwal) + transfer + totalPengeluaran
 * Ketika false:
 *   omzet = uangCash + transfer
 */
export function calculateOmzet({
  uangCash = 0,
  modalKembalianAwal = 0,
  transfer = 0,
  totalPengeluaran = 0,
  cashIsNetOfExpenses = CASH_IS_NET_OF_EXPENSES,
} = {}) {
  const cash = Number(uangCash) || 0;
  const modal = Number(modalKembalianAwal) || 0;
  const qris = Number(transfer) || 0;
  const expenses = Number(totalPengeluaran) || 0;

  if (cashIsNetOfExpenses) {
    return cash - modal + qris + expenses;
  }
  return cash + qris;
}

/**
 * Hitung rata-rata omzet per roti terjual.
 */
export function calculateRataRataPerRoti(omzet, rotiTerjual) {
  const sold = Number(rotiTerjual) || 0;
  if (sold <= 0) return 0;
  return (Number(omzet) || 0) / sold;
}

/**
 * Hitung estimasi laba = omzet - totalPengeluaran.
 */
export function calculateEstimasiLaba(omzet, totalPengeluaran) {
  return (Number(omzet) || 0) - (Number(totalPengeluaran) || 0);
}

/**
 * Hitung margin keuntungan (%) = (estimasiLaba / omzet) * 100.
 */
export function calculateMargin(estimasiLaba, omzet) {
  const rev = Number(omzet) || 0;
  if (rev <= 0) return 0;
  return ((Number(estimasiLaba) || 0) / rev) * 100;
}

/**
 * Hitung seluruh metrik turunan dari satu objek catatan harian.
 */
export function computeNoteMetrics(note) {
  if (!note) {
    return {
      rotiDibawa: 0,
      rotiTerjual: 0,
      sisaRoti: 0,
      totalPengeluaran: 0,
      uangCash: 0,
      modalKembalianAwal: 0,
      kasTunaiBersih: 0,
      transfer: 0,
      omzet: 0,
      rataRataPerRoti: 0,
      estimasiLaba: 0,
      margin: 0,
    };
  }

  const rotiDibawa = Number(note.rotiDibawa) || 0;
  const rotiTerjual = Number(note.rotiTerjual) || 0;
  const sisaRoti = Math.max(0, rotiDibawa - rotiTerjual);
  const totalPengeluaran = calculateTotalExpenses(note.pengeluaran);
  const uangCash = Number(note.uangCash) || 0;
  const modalKembalianAwal = Number(note.modalKembalianAwal) || 0;
  const transfer = Number(note.transfer) || 0;

  const omzet = calculateOmzet({
    uangCash,
    modalKembalianAwal,
    transfer,
    totalPengeluaran,
  });

  // Bagian tunai dari omzet: (uangCash - modalKembalianAwal) + totalPengeluaran jika kas bersih,
  // atau uangCash jika tidak bersih
  const tunaiOmzet = CASH_IS_NET_OF_EXPENSES
    ? uangCash - modalKembalianAwal + totalPengeluaran
    : uangCash;

  const rataRataPerRoti = calculateRataRataPerRoti(omzet, rotiTerjual);
  const estimasiLaba = calculateEstimasiLaba(omzet, totalPengeluaran);
  const margin = calculateMargin(estimasiLaba, omzet);

  return {
    rotiDibawa,
    rotiTerjual,
    sisaRoti,
    totalPengeluaran,
    uangCash,
    modalKembalianAwal,
    kasTunaiBersih: Math.max(0, uangCash - modalKembalianAwal),
    tunaiOmzet,
    transfer,
    omzet,
    rataRataPerRoti,
    estimasiLaba,
    margin,
  };
}

/**
 * Hitung persentase perubahan antar periode (untuk perbandingan bulan sebelumnya).
 * @param {number} current
 * @param {number} previous
 * @returns {{ percent: number | null, direction: 'up' | 'down' | 'flat' }}
 */
export function calculatePercentChange(current, previous) {
  const curr = Number(current) || 0;
  const prev = Number(previous) || 0;
  if (prev === 0) {
    if (curr === 0) return { percent: 0, direction: 'flat' };
    return { percent: null, direction: curr > 0 ? 'up' : 'down' };
  }
  const pct = ((curr - prev) / Math.abs(prev)) * 100;
  const rounded = Math.round(pct * 10) / 10;
  if (rounded > 0) return { percent: rounded, direction: 'up' };
  if (rounded < 0) return { percent: rounded, direction: 'down' };
  return { percent: 0, direction: 'flat' };
}
