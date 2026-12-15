const axios = require('axios');

function evaluateStockStatus(stok, batasMinimum) {
  const s = Number(stok);
  const b = Number(batasMinimum);
  if (s <= 0) return 'HABIS';
  if (s <= b) return 'MENIPIS';
  return 'AMAN';
}

function shouldNotifyTransition(prevStatus, nextStatus) {
  if (prevStatus === 'AMAN' && (nextStatus === 'MENIPIS' || nextStatus === 'HABIS')) {
    return true;
  }
  if (prevStatus === 'MENIPIS' && nextStatus === 'HABIS') {
    return true;
  }
  return false;
}

function parseChatIds(raw) {
  if (!raw || typeof raw !== 'string') return [];
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean)
    )
  );
}

function resolveRecipients(nextStatus, env = process.env) {
  if (nextStatus !== 'MENIPIS' && nextStatus !== 'HABIS') {
    return [];
  }
  return parseChatIds(env.TELEGRAM_CHAT_ID);
}

function escapeMarkdown(text) {
  return String(text || '').replace(/([_*`\[])/g, '\\$1');
}

function splitMessageChunks(message, maxLen = 4000) {
  if (!message || message.length <= maxLen) return message ? [message] : [];
  const chunks = [];
  let remaining = message;
  while (remaining.length > maxLen) {
    let splitIdx = remaining.lastIndexOf('\n\n', maxLen);
    if (splitIdx <= 0) splitIdx = remaining.lastIndexOf('\n', maxLen);
    if (splitIdx <= 0) splitIdx = maxLen;
    chunks.push(remaining.slice(0, splitIdx).trimEnd());
    remaining = remaining.slice(splitIdx).trimStart();
  }
  if (remaining.length > 0) chunks.push(remaining);
  return chunks;
}

function formatMultiItemAlertMessage(items = [], { snapshotUnavailable = false } = {}) {
  const menipis = [];
  const habis = [];

  for (const item of items) {
    const stok = Number(item.stok_terkini ?? item.newStok ?? 0);
    const min = Number(item.batas_minimum ?? item.batasMinimum ?? 0);
    const status = evaluateStockStatus(stok, min);
    const entry = {
      nama: escapeMarkdown(item.nama_barang || item.namaBarang || 'Barang'),
      stok,
      min,
      satuan: escapeMarkdown(item.satuan || 'pcs'),
    };
    if (status === 'HABIS') {
      habis.push(entry);
    } else if (status === 'MENIPIS') {
      menipis.push(entry);
    }
  }

  if (menipis.length === 0 && habis.length === 0) {
    return '';
  }

  const parts = ['📋 Peringatan Stok — ROKKUS'];

  if (menipis.length > 0) {
    parts.push(`\n⚠️ STOK MENIPIS (${menipis.length} barang)`);
    menipis.forEach((it, idx) => {
      parts.push(
        `\n${idx + 1}. ${it.nama}\n• Stok saat ini: ${it.stok} ${it.satuan}\n• Batas minimum: ${it.min} ${it.satuan}`
      );
    });
  }

  if (habis.length > 0) {
    parts.push(`\n🚨 STOK HABIS (${habis.length} barang)`);
    habis.forEach((it, idx) => {
      parts.push(
        `\n${idx + 1}. ${it.nama}\n• Stok saat ini: ${it.stok} ${it.satuan}\n• Batas minimum: ${it.min} ${it.satuan}`
      );
    });
  }

  parts.push(`\nTotal barang perlu diperhatikan: ${menipis.length + habis.length}`);
  if (snapshotUnavailable) {
    parts.push('Catatan: Daftar stok lengkap tidak tersedia; menampilkan item pemicu.');
  }

  return parts.join('\n');
}

function formatAlertMessage({ namaBarang, stokTerkini, batasMinimum, satuan, statusBaru }) {
  const unit = satuan || 'pcs';
  const icon = statusBaru === 'HABIS' ? '🚨' : '⚠️';
  return (
    `${icon} *Peringatan Stok ${statusBaru} — ROKKUS*\n` +
    `• Barang: ${namaBarang}\n` +
    `• Stok Saat Ini: ${stokTerkini} ${unit}\n` +
    `• Batas Minimum: ${batasMinimum} ${unit}`
  );
}

function sanitizeError(err, token) {
  const msg = err && err.message ? String(err.message) : 'Telegram API error';
  return token ? msg.split(token).join('[REDACTED]') : msg;
}

async function notifyStockTransition(
  { itemId, namaBarang, satuan = 'pcs', prevStok, newStok, batasMinimum, itemsSnapshot = null },
  { env = process.env, httpClient = axios, dbPool = null } = {}
) {
  const enabled = String(env.TELEGRAM_ENABLED || 'false').toLowerCase() === 'true';
  const dryRun = String(env.TELEGRAM_DRY_RUN || 'true').toLowerCase() === 'true';

  const prevStatus = evaluateStockStatus(prevStok, batasMinimum);
  const nextStatus = evaluateStockStatus(newStok, batasMinimum);

  if (!shouldNotifyTransition(prevStatus, nextStatus)) {
    return { sent: false, reason: 'no_alert_transition', prevStatus, nextStatus, results: [] };
  }

  const recipients = resolveRecipients(nextStatus, env);
  if (recipients.length === 0) {
    return { sent: false, reason: 'no_recipients', prevStatus, nextStatus, results: [] };
  }

  let snapshot = Array.isArray(itemsSnapshot) ? itemsSnapshot : null;
  let snapshotUnavailable = false;
  if (!snapshot) {
    try {
      const activePool = dbPool || require('../config/db');
      const res = await activePool.query(
        'SELECT id, nama_barang, satuan, stok_terkini, batas_minimum FROM items ORDER BY id ASC'
      );
      snapshot = res && Array.isArray(res.rows) ? res.rows : null;
    } catch (_dbErr) {
      snapshot = null;
      snapshotUnavailable = true;
    }
  }

  if (!snapshot || snapshot.length === 0) {
    snapshot = [{ nama_barang: namaBarang, satuan, stok_terkini: newStok, batas_minimum: batasMinimum }];
    if (!Array.isArray(itemsSnapshot)) snapshotUnavailable = true;
  }

  const text = formatMultiItemAlertMessage(snapshot, { snapshotUnavailable });
  if (!text) {
    return { sent: false, reason: 'no_low_or_empty_items', prevStatus, nextStatus, results: [] };
  }
  const chunks = splitMessageChunks(text, 4000);

  if (!enabled || dryRun) {
    const simulated = recipients.map((chatId) => ({
      chat_id: chatId,
      dryRun: true,
      payload: { chat_id: chatId, text, parse_mode: 'Markdown' },
    }));
    return { sent: true, dryRun: true, prevStatus, nextStatus, results: simulated };
  }

  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return { sent: false, reason: 'missing_telegram_token', prevStatus, nextStatus, results: [] };
  }

  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const results = [];
  for (const chatId of recipients) {
    try {
      const res = await httpClient.post(
        url,
        { chat_id: chatId, text, parse_mode: 'Markdown' },
        { headers: { 'Content-Type': 'application/json' }, timeout: 15000 }
      );
      results.push({ chat_id: chatId, ok: true, status: res.status, data: res.data });
    } catch (err) {
      results.push({ chat_id: chatId, ok: false, error: sanitizeError(err, token) });
    }
  }

  return {
    sent: results.some((r) => r.ok),
    dryRun: false,
    itemId,
    prevStatus,
    nextStatus,
    results,
  };
}

module.exports = {
  evaluateStockStatus,
  shouldNotifyTransition,
  resolveRecipients,
  formatAlertMessage,
  formatMultiItemAlertMessage,
  splitMessageChunks,
  escapeMarkdown,
  notifyStockTransition,
};
