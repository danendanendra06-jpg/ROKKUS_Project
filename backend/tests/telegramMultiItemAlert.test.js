const test = require('node:test');
const assert = require('node:assert/strict');

const {
  formatMultiItemAlertMessage,
  splitMessageChunks,
  notifyStockTransition,
} = require('../src/services/telegramAlertService');

const envDryRun = {
  TELEGRAM_ENABLED: 'true',
  TELEGRAM_DRY_RUN: 'true',
  TELEGRAM_CHAT_ID: '123456789',
  TELEGRAM_BOT_TOKEN: 'secret-token-xyz',
};

test('1. Satu barang menipis ditampilkan tanpa kategori habis', () => {
  const msg = formatMultiItemAlertMessage([
    { nama_barang: 'Roti Pandan', stok_terkini: 10, batas_minimum: 20, satuan: 'pcs' },
  ]);
  assert.match(msg, /STOK MENIPIS \(1 barang\)/);
  assert.doesNotMatch(msg, /STOK HABIS/);
  assert.match(msg, /Total barang perlu diperhatikan: 1/);
});

test('2 & 3 & 4 & 5 & 6. Kombinasi menipis dan habis, barang aman disembunyikan, satuan & batas minimum berbeda', () => {
  const msg = formatMultiItemAlertMessage([
    { nama_barang: 'Stok Roti Hijau Pandan', stok_terkini: 20, batas_minimum: 20, satuan: 'pcs' },
    { nama_barang: 'Keju Slice', stok_terkini: 3, batas_minimum: 9, satuan: 'pack' },
    { nama_barang: 'Sosis', stok_terkini: 0, batas_minimum: 10, satuan: 'pack' },
    { nama_barang: 'Tepung Terigu', stok_terkini: 50, batas_minimum: 10, satuan: 'kg' },
  ]);
  assert.match(msg, /STOK MENIPIS \(2 barang\)/);
  assert.match(msg, /STOK HABIS \(1 barang\)/);
  assert.match(msg, /20 pcs/);
  assert.match(msg, /3 pack/);
  assert.match(msg, /0 pack/);
  assert.doesNotMatch(msg, /Tepung Terigu/);
  assert.match(msg, /Total barang perlu diperhatikan: 3/);
});

test('7 & 8. Transisi tidak memenuhi syarat (MENIPIS->MENIPIS, HABIS->AMAN) tidak mengirim pesan', async () => {
  const r1 = await notifyStockTransition(
    { itemId: 1, namaBarang: 'Keju', prevStok: 5, newStok: 3, batasMinimum: 10 },
    { env: envDryRun }
  );
  assert.equal(r1.sent, false);
  assert.equal(r1.reason, 'no_alert_transition');

  const r2 = await notifyStockTransition(
    { itemId: 1, namaBarang: 'Keju', prevStok: 0, newStok: 20, batasMinimum: 10 },
    { env: envDryRun }
  );
  assert.equal(r2.sent, false);
});

test('9. Dry-run tanpa HTTP request nyata dengan snapshot PostgreSQL mock', async () => {
  const mockPool = {
    query: async () => ({
      rows: [
        { id: 1, nama_barang: 'Stok Roti Hijau Pandan', stok_terkini: 20, batas_minimum: 20, satuan: 'pcs' },
        { id: 2, nama_barang: 'Sosis', stok_terkini: 0, batas_minimum: 10, satuan: 'pack' },
      ],
    }),
  };

  let httpCalled = false;
  const fakeHttp = { post: async () => { httpCalled = true; } };

  const res = await notifyStockTransition(
    { itemId: 1, namaBarang: 'Stok Roti Hijau Pandan', prevStok: 25, newStok: 20, batasMinimum: 20 },
    { env: envDryRun, httpClient: fakeHttp, dbPool: mockPool }
  );

  assert.equal(res.sent, true);
  assert.equal(res.dryRun, true);
  assert.equal(httpCalled, false);
  assert.match(res.results[0].payload.text, /Total barang perlu diperhatikan: 2/);
});

test('10. Kegagalan database tetap fallback ke item pemicu dan kegagalan Telegram disanitasi', async () => {
  const failingPool = { query: async () => { throw new Error('DB down'); } };
  const failingHttp = {
    post: async () => { throw new Error('Failed https://api.telegram.org/botsecret-token-xyz/sendMessage'); },
  };

  const res = await notifyStockTransition(
    { itemId: 1, namaBarang: 'Keju', prevStok: 15, newStok: 5, batasMinimum: 10 },
    {
      env: { ...envDryRun, TELEGRAM_DRY_RUN: 'false' },
      httpClient: failingHttp,
      dbPool: failingPool,
    }
  );
  assert.equal(res.sent, false);
  assert.ok(!res.results[0].error.includes('secret-token-xyz'));
});

test('11. Pesan panjang (>4000 char) dibagi aman tanpa menghilangkan item dan karakter khusus di-escape', () => {
  const manyItems = Array.from({ length: 80 }, (_, i) => ({
    nama_barang: `Item_Khusus_*[${i}]`,
    stok_terkini: 1,
    batas_minimum: 10,
    satuan: 'pcs',
  }));
  const msg = formatMultiItemAlertMessage(manyItems);
  const chunks = splitMessageChunks(msg, 4000);
  assert.ok(chunks.length >= 2);
  for (const ch of chunks) {
    assert.ok(ch.length <= 4000);
  }
  assert.match(chunks.join('\n'), /Item\\_Khusus\\_\\\*\\\[79]/);
});
