/**
 * Format ISO or YYYY-MM-DD date string to Indonesian formatted date
 */
export function formatDateIndo(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

/**
 * Format datetime string to Indonesian datetime format
 */
export function formatDateTimeIndo(dateTimeStr) {
  if (!dateTimeStr) return '-';
  const d = new Date(dateTimeStr);
  if (isNaN(d.getTime())) return dateTimeStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d).replace('.', ':');
}

/**
 * Relative days helper, e.g. "Hari ini", "Kemarin", "X hari lalu"
 */
export function formatDaysAgo(dateStr) {
  if (!dateStr) return '-';
  const target = new Date(dateStr);
  const now = new Date();
  
  // Strip time part for pure day comparison
  const targetMidnight = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const diffTime = nowMidnight.getTime() - targetMidnight.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Hari ini';
  if (diffDays === 1) return 'Kemarin';
  return `${diffDays} hari lalu`;
}

/**
 * Get current date as YYYY-MM-DD
 */
export function getTodayDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Get date string (YYYY-MM-DD) for N days ago from today (or from baseDateStr).
 */
export function getPastDateString(daysAgo, baseDateStr = null) {
  const d = baseDateStr ? new Date(`${baseDateStr}T00:00:00`) : new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Get current month as YYYY-MM.
 */
export function getCurrentMonthString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Get previous month YYYY-MM from a given YYYY-MM string.
 */
export function getPreviousMonthString(monthStr) {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) {
    return getCurrentMonthString();
  }
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Get { from, to, daysInMonth } for a YYYY-MM string.
 */
export function getMonthRange(monthStr) {
  const [y, m] = (monthStr || getCurrentMonthString()).split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  return {
    from: `${y}-${mm}-01`,
    to: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`,
    daysInMonth: lastDay,
  };
}

/**
 * Format YYYY-MM menjadi "Desember 2026".
 */
export function formatMonthYearIndo(monthStr) {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return monthStr || '-';
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(d);
}

/**
 * Generate array of YYYY-MM-DD strings from `from` to `to` inclusive.
 */
export function getDateListBetween(from, to) {
  if (!from || !to || from > to) return [];
  const list = [];
  const curr = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  while (curr <= end) {
    const y = curr.getFullYear();
    const m = String(curr.getMonth() + 1).padStart(2, '0');
    const d = String(curr.getDate()).padStart(2, '0');
    list.push(`${y}-${m}-${d}`);
    curr.setDate(curr.getDate() + 1);
  }
  return list;
}
