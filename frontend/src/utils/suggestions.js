import { COUNTABLE_INGREDIENT_PRESETS } from '../config/constants';

/**
 * Bangun saran autocomplete terurut berdasarkan frekuensi dari catatan harian lampau & daftar menu.
 * @param {Array} notes - Catatan harian terurut terbaru/bebas
 * @param {Array} menuItems - Daftar menu gerai
 */
export function buildDailyNoteSuggestions(notes = [], menuItems = []) {
  const sortedNotes = [...notes].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  // 1. Pengeluaran: Keterangan + nominal terakhir + kategori terakhir + frekuensi
  const expenseMap = new Map();
  sortedNotes.forEach((note) => {
    (note.pengeluaran || []).forEach((exp) => {
      const label = String(exp?.keterangan || '').trim();
      if (!label) return;
      const key = label.toLowerCase();
      const existing = expenseMap.get(key);
      if (!existing) {
        expenseMap.set(key, {
          keterangan: label,
          lastNominal: Number(exp.nominal) || 0,
          lastKategori: exp.kategori || 'Lainnya',
          count: 1,
        });
      } else {
        existing.count += 1;
      }
    });
  });

  const expenses = Array.from(expenseMap.values()).sort(
    (a, b) => b.count - a.count || a.keterangan.localeCompare(b.keterangan)
  );

  // 2. Noted names: gabungkan nama menu + nama Noted sebelumnya, urut frekuensi lalu abjad
  const notedFreq = new Map();
  const displayNoted = new Map();

  sortedNotes.forEach((note) => {
    (note.noted || []).forEach((item) => {
      const name = String(item?.name || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      notedFreq.set(key, (notedFreq.get(key) || 0) + 1);
      if (!displayNoted.has(key)) displayNoted.set(key, name);
    });
  });

  menuItems.forEach((m) => {
    const name = String(m?.name || '').trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (!notedFreq.has(key)) notedFreq.set(key, 0);
    displayNoted.set(key, name);
  });

  const notedNames = Array.from(displayNoted.entries())
    .sort((a, b) => (notedFreq.get(b[0]) || 0) - (notedFreq.get(a[0]) || 0) || a[1].localeCompare(b[1]))
    .map(([, label]) => label);

  // 3. Stok Bahan Terhitung: preset + nama sebelumnya
  const ingFreq = new Map();
  const displayIng = new Map();

  COUNTABLE_INGREDIENT_PRESETS.forEach((preset) => {
    const key = preset.toLowerCase();
    ingFreq.set(key, 1);
    displayIng.set(key, preset);
  });

  sortedNotes.forEach((note) => {
    (note.stokBahanTerhitung || []).forEach((row) => {
      const name = String(row?.nama || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      ingFreq.set(key, (ingFreq.get(key) || 0) + 1);
      if (!displayIng.has(key)) displayIng.set(key, name);
    });
  });

  const countableIngredients = Array.from(displayIng.entries())
    .sort((a, b) => (ingFreq.get(b[0]) || 0) - (ingFreq.get(a[0]) || 0) || a[1].localeCompare(b[1]))
    .map(([, label]) => label);

  // 4. Barang Kosong tags
  const emptyFreq = new Map();
  const displayEmpty = new Map();

  sortedNotes.forEach((note) => {
    (note.barangKosong || []).forEach((tag) => {
      const name = String(tag || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      emptyFreq.set(key, (emptyFreq.get(key) || 0) + 1);
      if (!displayEmpty.has(key)) displayEmpty.set(key, name);
    });
  });

  const barangKosongTags = Array.from(displayEmpty.entries())
    .sort((a, b) => (emptyFreq.get(b[0]) || 0) - (emptyFreq.get(a[0]) || 0) || a[1].localeCompare(b[1]))
    .map(([, label]) => label);

  return {
    expenses,
    notedNames,
    countableIngredients,
    barangKosongTags,
  };
}
