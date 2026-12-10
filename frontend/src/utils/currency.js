/**
 * Format angka menjadi format Rupiah Indonesia tanpa spasi (mis. Rp1.270.000 atau -Rp150.000).
 * @param {number|string|null|undefined} amount
 * @returns {string}
 */
export function formatRupiah(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 'Rp0';
  const rounded = Math.round(num);
  const absFormatted = new Intl.NumberFormat('id-ID').format(Math.abs(rounded));
  return rounded < 0 ? `-Rp${absFormatted}` : `Rp${absFormatted}`;
}

/**
 * Format ringkas untuk label sumbu grafik (mis. Rp1,3 jt / Rp450 rb).
 * @param {number} amount
 * @returns {string}
 */
export function formatRupiahCompact(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 'Rp0';
  const abs = Math.abs(num);
  const prefix = num < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${prefix}Rp${(abs / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  }
  if (abs >= 1_000) {
    return `${prefix}Rp${Math.round(abs / 1_000)} rb`;
  }
  return `${prefix}Rp${Math.round(abs)}`;
}

/**
 * Ambil angka rupiah bulat >= 0 dari input string/number.
 * @param {string|number} value
 * @returns {number}
 */
export function parseRupiahInput(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  }
  const digits = String(value || '').replace(/[^\d]/g, '');
  if (!digits) return 0;
  return Math.max(0, parseInt(digits, 10) || 0);
}
