const test = require('node:test');
const assert = require('node:assert/strict');
const {
  evaluateStockStatus,
  shouldNotifyTransition,
  resolveRecipients,
  notifyStockTransition,
} = require('../src/services/telegramAlertService');

test('evaluateStockStatus mengikuti aturan HABIS, MENIPIS, AMAN', () => {
  assert.equal(evaluateStockStatus(0, 5), 'HABIS');
  assert.equal(evaluateStockStatus(5, 5), 'MENIPIS');
  assert.equal(evaluateStockStatus(6, 5), 'AMAN');
});

test('shouldNotifyTransition mencegah duplikasi pada kondisi sama', () => {
  assert.equal(shouldNotifyTransition('AMAN', 'MENIPIS'), true);
  assert.equal(shouldNotifyTransition('AMAN', 'HABIS'), true);
  assert.equal(shouldNotifyTransition('MENIPIS', 'HABIS'), true);
  assert.equal(shouldNotifyTransition('MENIPIS', 'MENIPIS'), false);
  assert.equal(shouldNotifyTransition('HABIS', 'HABIS'), false);
});

test('resolveRecipients menggunakan satu TELEGRAM_CHAT_ID untuk MENIPIS dan HABIS', () => {
  assert.deepEqual(resolveRecipients('MENIPIS', { TELEGRAM_CHAT_ID: '12345' }), ['12345']);
  assert.deepEqual(resolveRecipients('HABIS', { TELEGRAM_CHAT_ID: '12345' }), ['12345']);
  assert.deepEqual(resolveRecipients('AMAN', { TELEGRAM_CHAT_ID: '12345' }), []);
});

test('notifyStockTransition mode dry-run tidak mengirim HTTP nyata', async () => {
  let called = 0;
  const mockHttp = { post: async () => { called += 1; return { status: 200, data: {} }; } };
  const res = await notifyStockTransition(
    { itemId: 1, namaBarang: 'Roti Coklat', satuan: 'pcs', prevStok: 10, newStok: 4, batasMinimum: 5 },
    {
      env: { TELEGRAM_ENABLED: 'true', TELEGRAM_DRY_RUN: 'true', TELEGRAM_CHAT_ID: '12345' },
      httpClient: mockHttp,
    }
  );
  assert.equal(called, 0);
  assert.equal(res.sent, true);
  assert.equal(res.dryRun, true);
});

test('notifyStockTransition menyensor token saat Telegram API gagal', async () => {
  const secretToken = '999999:SECRET_BOT_TOKEN';
  const failingHttp = {
    post: async () => {
      throw new Error(`Request failed: https://api.telegram.org/bot${secretToken}/sendMessage`);
    },
  };
  const res = await notifyStockTransition(
    { itemId: 1, namaBarang: 'Roti Coklat', satuan: 'pcs', prevStok: 4, newStok: 0, batasMinimum: 5 },
    {
      env: {
        TELEGRAM_ENABLED: 'true',
        TELEGRAM_DRY_RUN: 'false',
        TELEGRAM_BOT_TOKEN: secretToken,
        TELEGRAM_CHAT_ID: '12345',
      },
      httpClient: failingHttp,
    }
  );
  assert.equal(res.sent, false);
  assert.equal(res.results[0].ok, false);
  assert.equal(res.results[0].error.includes(secretToken), false);
});
