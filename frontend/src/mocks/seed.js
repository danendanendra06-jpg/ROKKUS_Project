import { getTodayDateString } from '../utils/date';

const today = getTodayDateString();

// Helper to calculate past dates (YYYY-MM-DD)
function getPastDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const initialBreadStock = {
  name: "Roti Hijau Pandan",
  unit: "pcs",
  stock: 45,
  initialStock: 0,
  masukHariIni: 100,
  keluarHariIni: 55,
  updatedAt: `${today} 16:45`,
};

export const initialMenuItems = [
  // Roti Manis (harga opsional fiktif untuk estimasi omzet di /keuangan/omzet)
  { id: 'm-1', name: 'Lotus Biscoff', category: 'Roti Manis', tag: 'Baru', todaySales: 2, harga: 18000 },
  { id: 'm-2', name: 'Coklat Keju', category: 'Roti Manis', tag: 'Best Seller', todaySales: 10, harga: 15000 },
  { id: 'm-3', name: 'Coklat Kacang', category: 'Roti Manis', tag: null, todaySales: 3, harga: 14000 },
  { id: 'm-4', name: 'Nutella Keju', category: 'Roti Manis', tag: 'Best Seller', todaySales: 7, harga: 17000 },
  { id: 'm-5', name: 'Silverqueen Keju', category: 'Roti Manis', tag: null, todaySales: 2, harga: 17000 },
  { id: 'm-6', name: 'Ovomaltine Keju', category: 'Roti Manis', tag: 'Best Seller', todaySales: 4, harga: 18000 },
  { id: 'm-7', name: 'Srikaya', category: 'Roti Manis', tag: 'Best Seller', todaySales: 2, harga: 13000 },
  { id: 'm-8', name: 'Coklat Crunchy', category: 'Roti Manis', tag: 'Best Seller', todaySales: 14, harga: 15000 },
  { id: 'm-9', name: 'Keju', category: 'Roti Manis', tag: null, todaySales: 0, harga: null },
  { id: 'm-10', name: 'Strawberry', category: 'Roti Manis', tag: null, todaySales: 0, harga: null },
  { id: 'm-11', name: 'Blueberry', category: 'Roti Manis', tag: null, todaySales: 0, harga: null },
  { id: 'm-12', name: 'Tiramisu', category: 'Roti Manis', tag: null, todaySales: 0, harga: 14000 },
  { id: 'm-13', name: 'Greentea', category: 'Roti Manis', tag: null, todaySales: 0, harga: 14000 },
  { id: 'm-14', name: 'Kacang (Peanut Butter)', category: 'Roti Manis', tag: null, todaySales: 0, harga: 13000 },
  { id: 'm-15', name: 'Nutella', category: 'Roti Manis', tag: null, todaySales: 0, harga: 16000 },
  { id: 'm-16', name: 'Silverqueen', category: 'Roti Manis', tag: null, todaySales: 0, harga: 16000 },
  { id: 'm-17', name: 'Ovomaltine', category: 'Roti Manis', tag: null, todaySales: 0, harga: 17000 },

  // Roti Asin
  { id: 'm-18', name: 'Telur Mayo', category: 'Roti Asin', tag: 'Best Seller', todaySales: 6, harga: 14000 },
  { id: 'm-19', name: 'Sosis Mayo', category: 'Roti Asin', tag: null, todaySales: 0, harga: 15000 },
  { id: 'm-20', name: 'Telur Sosis Mayo', category: 'Roti Asin', tag: null, todaySales: 0, harga: 17000 },
  { id: 'm-21', name: 'Beef Mayo', category: 'Roti Asin', tag: 'Best Seller', todaySales: 5, harga: 16000 },
  { id: 'm-22', name: 'Beef Sosis Mayo', category: 'Roti Asin', tag: null, todaySales: 0, harga: 18000 },
  { id: 'm-23', name: 'Telur Beef', category: 'Roti Asin', tag: null, todaySales: 0, harga: 17000 },
  { id: 'm-24', name: 'Double Beef', category: 'Roti Asin', tag: null, todaySales: 0, harga: null },
  { id: 'm-25', name: 'Telur Beef Sosis', category: 'Roti Asin', tag: 'Best Seller', todaySales: 0, harga: 19000 },

  // Tambahan
  { id: 'm-26', name: 'Keju Slice', category: 'Tambahan', tag: 'Baru', todaySales: 3, harga: null },
  { id: 'm-27', name: 'Keju Parut', category: 'Tambahan', tag: 'Best Seller', todaySales: 8, harga: null },
  { id: 'm-28', name: 'Telur', category: 'Tambahan', tag: null, todaySales: 2, harga: null },
  { id: 'm-29', name: 'Selai Lain', category: 'Tambahan', tag: null, todaySales: 1, harga: null },
];

export const initialToppings = [
  {
    id: 'top-1',
    name: 'Coklat',
    status: 'Aman',
    purchases: [
      { id: 'tp-101', date: getPastDate(15), qty: 5, unit: 'kg', recordedBy: 'Budi Santoso' },
      { id: 'tp-102', date: getPastDate(7), qty: 5, unit: 'kg', recordedBy: 'Budi Santoso' },
      { id: 'tp-103', date: getPastDate(1), qty: 5, unit: 'kg', recordedBy: 'Budi Santoso' },
    ]
  },
  {
    id: 'top-2',
    name: 'Keju Parut',
    status: 'Hampir Habis',
    purchases: [
      { id: 'tp-201', date: getPastDate(12), qty: 4, unit: 'kg', recordedBy: 'Budi Santoso' },
      { id: 'tp-202', date: getPastDate(4), qty: 4, unit: 'kg', recordedBy: 'Budi Santoso' },
    ]
  },
  {
    id: 'top-3',
    name: 'Keju Slice',
    status: 'Aman',
    purchases: [
      { id: 'tp-301', date: getPastDate(18), qty: 6, unit: 'pack', recordedBy: 'Budi Santoso' },
      { id: 'tp-302', date: getPastDate(9), qty: 6, unit: 'pack', recordedBy: 'Budi Santoso' },
      { id: 'tp-303', date: getPastDate(2), qty: 6, unit: 'pack', recordedBy: 'Budi Santoso' },
    ]
  },
  {
    id: 'top-4',
    name: 'Nutella',
    status: 'Habis',
    purchases: [
      { id: 'tp-401', date: getPastDate(20), qty: 3, unit: 'toples', recordedBy: 'Budi Santoso' },
      { id: 'tp-402', date: getPastDate(8), qty: 2, unit: 'toples', recordedBy: 'Budi Santoso' },
    ]
  },
  {
    id: 'top-5',
    name: 'Silverqueen',
    status: 'Aman',
    purchases: [
      { id: 'tp-501', date: getPastDate(14), qty: 10, unit: 'pcs', recordedBy: 'Budi Santoso' },
      { id: 'tp-502', date: getPastDate(5), qty: 10, unit: 'pcs', recordedBy: 'Budi Santoso' },
    ]
  },
  {
    id: 'top-6',
    name: 'Ovomaltine',
    status: 'Hampir Habis',
    purchases: [
      { id: 'tp-601', date: getPastDate(16), qty: 3, unit: 'toples', recordedBy: 'Budi Santoso' },
      { id: 'tp-602', date: getPastDate(6), qty: 3, unit: 'toples', recordedBy: 'Budi Santoso' },
    ]
  },
  {
    id: 'top-7',
    name: 'Lotus Biscoff',
    status: 'Aman',
    purchases: [
      { id: 'tp-701', date: getPastDate(3), qty: 4, unit: 'toples', recordedBy: 'Budi Santoso' },
    ]
  },
  {
    id: 'top-8',
    name: 'Selai Kacang',
    status: 'Aman',
    purchases: [
      { id: 'tp-801', date: getPastDate(21), qty: 3, unit: 'kg', recordedBy: 'Budi Santoso' },
      { id: 'tp-802', date: getPastDate(10), qty: 3, unit: 'kg', recordedBy: 'Budi Santoso' },
    ]
  },
  {
    id: 'top-9',
    name: 'Srikaya',
    status: 'Hampir Habis',
    purchases: [
      { id: 'tp-901', date: getPastDate(14), qty: 2, unit: 'toples', recordedBy: 'Budi Santoso' },
      { id: 'tp-902', date: getPastDate(5), qty: 2, unit: 'toples', recordedBy: 'Budi Santoso' },
    ]
  },
  {
    id: 'top-10',
    name: 'Telur',
    status: 'Aman',
    purchases: [
      { id: 'tp-1001', date: getPastDate(12), qty: 5, unit: 'kg', recordedBy: 'Budi Santoso' },
      { id: 'tp-1002', date: getPastDate(6), qty: 5, unit: 'kg', recordedBy: 'Budi Santoso' },
      { id: 'tp-1003', date: getPastDate(1), qty: 5, unit: 'kg', recordedBy: 'Budi Santoso' },
    ]
  },
  {
    id: 'top-11',
    name: 'Sosis',
    status: 'Aman',
    purchases: [
      { id: 'tp-1101', date: getPastDate(10), qty: 6, unit: 'pack', recordedBy: 'Budi Santoso' },
      { id: 'tp-1102', date: getPastDate(3), qty: 6, unit: 'pack', recordedBy: 'Budi Santoso' },
    ]
  },
  {
    id: 'top-12',
    name: 'Beef',
    status: 'Hampir Habis',
    purchases: [
      { id: 'tp-1201', date: getPastDate(11), qty: 5, unit: 'pack', recordedBy: 'Budi Santoso' },
      { id: 'tp-1202', date: getPastDate(4), qty: 5, unit: 'pack', recordedBy: 'Budi Santoso' },
    ]
  },
  {
    id: 'top-13',
    name: 'Mayo',
    status: 'Aman',
    purchases: [
      { id: 'tp-1301', date: getPastDate(14), qty: 4, unit: 'kg', recordedBy: 'Budi Santoso' },
      { id: 'tp-1302', date: getPastDate(7), qty: 4, unit: 'kg', recordedBy: 'Budi Santoso' },
    ]
  },
];

export const initialTransactions = [
  {
    id: 'trx-12',
    datetime: `${today} 16:30`,
    date: today,
    type: 'keluar',
    totalQty: 6,
    details: 'Coklat Crunchy 4, Telur Mayo 2',
    items: [
      { menuItemId: 'm-8', name: 'Coklat Crunchy', qty: 4, category: 'Roti Manis' },
      { menuItemId: 'm-18', name: 'Telur Mayo', qty: 2, category: 'Roti Asin' },
    ],
    cookingMethod: 'Kukus',
    stockAfter: 45,
    recordedBy: 'Budi Santoso',
    note: 'Pelanggan minta kukus hangat'
  },
  {
    id: 'trx-11',
    datetime: `${today} 15:45`,
    date: today,
    type: 'keluar',
    totalQty: 9,
    details: 'Coklat Keju 5, Nutella Keju 4, Keju Slice 2 (Tambahan)',
    items: [
      { menuItemId: 'm-2', name: 'Coklat Keju', qty: 5, category: 'Roti Manis' },
      { menuItemId: 'm-4', name: 'Nutella Keju', qty: 4, category: 'Roti Manis' },
      { menuItemId: 'm-26', name: 'Keju Slice', qty: 2, category: 'Tambahan' },
    ],
    cookingMethod: 'Bakar',
    stockAfter: 51,
    recordedBy: 'Budi Santoso',
    note: ''
  },
  {
    id: 'trx-10',
    datetime: `${today} 14:15`,
    date: today,
    type: 'keluar',
    totalQty: 8,
    details: 'Beef Mayo 5, Coklat Kacang 3',
    items: [
      { menuItemId: 'm-21', name: 'Beef Mayo', qty: 5, category: 'Roti Asin' },
      { menuItemId: 'm-3', name: 'Coklat Kacang', qty: 3, category: 'Roti Manis' },
    ],
    cookingMethod: 'Bakar',
    stockAfter: 60,
    recordedBy: 'Budi Santoso',
    note: ''
  },
  {
    id: 'trx-9',
    datetime: `${today} 13:30`,
    date: today,
    type: 'masuk',
    totalQty: 40,
    details: 'Sesi 2 - Pasokan Siang',
    session: 'Sesi 2',
    cookingMethod: '-',
    stockAfter: 68,
    recordedBy: 'Budi Santoso',
    note: 'Stok tambahan dari dapur pusat'
  },
  {
    id: 'trx-8',
    datetime: `${today} 12:20`,
    date: today,
    type: 'keluar',
    totalQty: 10,
    details: 'Coklat Crunchy 6, Telur Mayo 4',
    items: [
      { menuItemId: 'm-8', name: 'Coklat Crunchy', qty: 6, category: 'Roti Manis' },
      { menuItemId: 'm-18', name: 'Telur Mayo', qty: 4, category: 'Roti Asin' },
    ],
    cookingMethod: 'Kukus',
    stockAfter: 28,
    recordedBy: 'Budi Santoso',
    note: 'Ramai jam makan siang'
  },
  {
    id: 'trx-7',
    datetime: `${today} 11:10`,
    date: today,
    type: 'keluar',
    totalQty: 8,
    details: 'Coklat Keju 5, Nutella Keju 3',
    items: [
      { menuItemId: 'm-2', name: 'Coklat Keju', qty: 5, category: 'Roti Manis' },
      { menuItemId: 'm-4', name: 'Nutella Keju', qty: 3, category: 'Roti Manis' },
    ],
    cookingMethod: 'Bakar',
    stockAfter: 38,
    recordedBy: 'Budi Santoso',
    note: ''
  },
  {
    id: 'trx-6',
    datetime: `${today} 10:00`,
    date: today,
    type: 'keluar',
    totalQty: 6,
    details: 'Ovomaltine Keju 4, Silverqueen Keju 2',
    items: [
      { menuItemId: 'm-6', name: 'Ovomaltine Keju', qty: 4, category: 'Roti Manis' },
      { menuItemId: 'm-5', name: 'Silverqueen Keju', qty: 2, category: 'Roti Manis' },
    ],
    cookingMethod: 'Kukus',
    stockAfter: 46,
    recordedBy: 'Budi Santoso',
    note: ''
  },
  {
    id: 'trx-5',
    datetime: `${today} 09:15`,
    date: today,
    type: 'keluar',
    totalQty: 8,
    details: 'Coklat Crunchy 4, Lotus Biscoff 2, Srikaya 2',
    items: [
      { menuItemId: 'm-8', name: 'Coklat Crunchy', qty: 4, category: 'Roti Manis' },
      { menuItemId: 'm-1', name: 'Lotus Biscoff', qty: 2, category: 'Roti Manis' },
      { menuItemId: 'm-7', name: 'Srikaya', qty: 2, category: 'Roti Manis' },
    ],
    cookingMethod: 'Kukus',
    stockAfter: 52,
    recordedBy: 'Budi Santoso',
    note: ''
  },
  {
    id: 'trx-4',
    datetime: `${today} 08:00`,
    date: today,
    type: 'masuk',
    totalQty: 60,
    details: 'Sesi 1 - Pasokan Pagi Buka Outlet',
    session: 'Sesi 1',
    cookingMethod: '-',
    stockAfter: 60,
    recordedBy: 'Budi Santoso',
    note: 'Kondisi roti kukus pandan segar'
  },
  // Yesterday's transactions
  {
    id: 'trx-3',
    datetime: `${getPastDate(1)} 20:30`,
    date: getPastDate(1),
    type: 'keluar',
    totalQty: 12,
    details: 'Coklat Keju 6, Beef Mayo 6',
    items: [
      { menuItemId: 'm-2', name: 'Coklat Keju', qty: 6, category: 'Roti Manis' },
      { menuItemId: 'm-21', name: 'Beef Mayo', qty: 6, category: 'Roti Asin' },
    ],
    cookingMethod: 'Bakar',
    stockAfter: 8,
    recordedBy: 'Budi Santoso',
    note: 'Penutupan outlet malam'
  },
  {
    id: 'trx-2',
    datetime: `${getPastDate(1)} 14:00`,
    date: getPastDate(1),
    type: 'masuk',
    totalQty: 50,
    details: 'Sesi 2 - Pasokan Siang',
    session: 'Sesi 2',
    cookingMethod: '-',
    stockAfter: 72,
    recordedBy: 'Budi Santoso',
    note: ''
  },
  {
    id: 'trx-1',
    datetime: `${getPastDate(1)} 08:00`,
    date: getPastDate(1),
    type: 'masuk',
    totalQty: 70,
    details: 'Sesi 1 - Pasokan Pagi Buka Outlet',
    session: 'Sesi 1',
    cookingMethod: '-',
    stockAfter: 70,
    recordedBy: 'Budi Santoso',
    note: ''
  },
];

// ============================================================================
// Historical Transactions (daysAgo 2..65) untuk analitik produk per periode
// ============================================================================
const HISTORICAL_MENU_POOL = [
  { menuItemId: 'm-8', name: 'Coklat Crunchy', category: 'Roti Manis' },
  { menuItemId: 'm-2', name: 'Coklat Keju', category: 'Roti Manis' },
  { menuItemId: 'm-4', name: 'Nutella Keju', category: 'Roti Manis' },
  { menuItemId: 'm-18', name: 'Telur Mayo', category: 'Roti Asin' },
  { menuItemId: 'm-21', name: 'Beef Mayo', category: 'Roti Asin' },
  { menuItemId: 'm-6', name: 'Ovomaltine Keju', category: 'Roti Manis' },
  { menuItemId: 'm-7', name: 'Srikaya', category: 'Roti Manis' },
  { menuItemId: 'm-1', name: 'Lotus Biscoff', category: 'Roti Manis' },
  { menuItemId: 'm-5', name: 'Silverqueen Keju', category: 'Roti Manis' },
  { menuItemId: 'm-3', name: 'Coklat Kacang', category: 'Roti Manis' },
  { menuItemId: 'm-9', name: 'Keju', category: 'Roti Manis' },
  { menuItemId: 'm-19', name: 'Sosis Mayo', category: 'Roti Asin' },
  { menuItemId: 'm-25', name: 'Telur Beef Sosis', category: 'Roti Asin' },
];

const MISSING_NOTE_DAYS_AGO = new Set([0, 4, 11, 19, 26, 42, 55]);
const LOSS_DAYS_AGO = new Set([6, 22, 39]);
const SOLD_OUT_DAYS_AGO = new Set([2, 8, 15, 32, 48]);

const RECURRING_EXPENSES = [
  { keterangan: 'Es Batu Kristal', kategori: 'Operasional', nominal: 15000 },
  { keterangan: 'Gas Elpiji 3kg', kategori: 'Operasional', nominal: 22000 },
  { keterangan: 'Kantong Plastik Sedang', kategori: 'Kemasan', nominal: 18000 },
  { keterangan: 'Box Kraft Roti', kategori: 'Kemasan', nominal: 45000 },
  { keterangan: 'Margarin & Susu Kental', kategori: 'Bahan Baku', nominal: 65000 },
  { keterangan: 'Telur Ayam 1 Krat', kategori: 'Bahan Baku', nominal: 54000 },
  { keterangan: 'Parkir & Kebersihan Gerai', kategori: 'Lainnya', nominal: 10000 },
  { keterangan: 'Keju Parut 2kg', kategori: 'Topping', nominal: 115000 },
  { keterangan: 'Beef Patty & Sosis', kategori: 'Topping', nominal: 145000 },
];

const EMPTY_TAG_POOL = ['Nutella', 'Plastik Cup', 'Keju Parut', 'Tisu Gerai', 'Box Kraft'];

for (let daysAgo = 2; daysAgo <= 65; daysAgo++) {
  const dateStr = getPastDate(daysAgo);
  const baseQty = 58 + ((daysAgo * 7) % 38);
  const itemA = HISTORICAL_MENU_POOL[daysAgo % 5];
  const itemB = HISTORICAL_MENU_POOL[(daysAgo + 2) % HISTORICAL_MENU_POOL.length];
  const itemC = HISTORICAL_MENU_POOL[(daysAgo + 5) % HISTORICAL_MENU_POOL.length];
  const itemD = HISTORICAL_MENU_POOL[(daysAgo + 8) % HISTORICAL_MENU_POOL.length];

  const qA = Math.round(baseQty * 0.35);
  const qB = Math.round(baseQty * 0.28);
  const qC = Math.round(baseQty * 0.22);
  const qD = Math.max(2, baseQty - qA - qB - qC);
  const totalQty = qA + qB + qC + qD;

  initialTransactions.push({
    id: `trx-hist-${daysAgo}`,
    datetime: `${dateStr} 20:45`,
    date: dateStr,
    type: 'keluar',
    totalQty,
    details: `${itemA.name} ${qA}, ${itemB.name} ${qB}, ${itemC.name} ${qC}, ${itemD.name} ${qD}`,
    items: [
      { ...itemA, qty: qA },
      { ...itemB, qty: qB },
      { ...itemC, qty: qC },
      { ...itemD, qty: qD },
    ],
    cookingMethod: daysAgo % 2 === 0 ? 'Kukus' : 'Bakar',
    stockAfter: 10 + (daysAgo % 20),
    recordedBy: 'Pemilik ROKKUS',
    note: 'Rekap penjualan harian',
  });
}

// ============================================================================
// Seed 60+ Hari Catatan Harian Fiktif (hari ini & beberapa tanggal kosong)
// ============================================================================
function buildSeedDailyNotes() {
  const notes = [];

  for (let daysAgo = 1; daysAgo <= 65; daysAgo++) {
    if (MISSING_NOTE_DAYS_AGO.has(daysAgo)) continue;

    const dateStr = getPastDate(daysAgo);
    const isSoldOut = SOLD_OUT_DAYS_AGO.has(daysAgo);
    const isLossDay = LOSS_DAYS_AGO.has(daysAgo);

    const rotiDibawa = daysAgo === 1 ? 120 : 85 + ((daysAgo * 9) % 40);
    const histTrx = initialTransactions.find((t) => t.date === dateStr && t.type === 'keluar');
    const baseSold = histTrx ? histTrx.totalQty : 70 + ((daysAgo * 5) % 30);
    const rotiTerjual =
      daysAgo === 1
        ? 104
        : isSoldOut
        ? rotiDibawa
        : Math.min(rotiDibawa - 4, Math.max(42, baseSold + (daysAgo % 5 === 0 ? 3 : 0)));
    const sisaRoti = Math.max(0, rotiDibawa - rotiTerjual);

    let pengeluaran = [];
    if (daysAgo === 1) {
      pengeluaran = [
        { keterangan: 'Gas Elpiji 3kg', kategori: 'Operasional', nominal: 22000 },
        { keterangan: 'Es Batu Kristal', kategori: 'Operasional', nominal: 15000 },
        { keterangan: 'Kantong Plastik Sedang', kategori: 'Kemasan', nominal: 18000 },
      ];
    } else if (isLossDay) {
      pengeluaran = [
        { keterangan: 'Restok Coklat & Selai Bulanan', kategori: 'Topping', nominal: 920000 },
        { keterangan: 'Tepung & Bahan Adonan Pusat', kategori: 'Bahan Baku', nominal: 540000 },
        { keterangan: 'Box Kraft Roti', kategori: 'Kemasan', nominal: 185000 },
      ];
    } else {
      const exp1 = RECURRING_EXPENSES[daysAgo % RECURRING_EXPENSES.length];
      const exp2 = RECURRING_EXPENSES[(daysAgo + 3) % RECURRING_EXPENSES.length];
      pengeluaran = [{ ...exp1 }];
      if (daysAgo % 2 === 1) {
        pengeluaran.push({ ...exp2 });
      }
      if (daysAgo % 5 === 0) {
        pengeluaran.push({
          keterangan: 'Token Listrik Outlet',
          kategori: 'Operasional',
          nominal: 50000,
        });
      }
    }

    const totalPengeluaran = pengeluaran.reduce((s, e) => s + e.nominal, 0);

    // Omzet realistis ~Rp14.500-15.800 per roti
    const avgPrice = 14600 + ((daysAgo * 250) % 1400);
    const targetOmzet =
      daysAgo === 1
        ? 1540000
        : isLossDay
        ? Math.round((rotiTerjual * 13500) / 5000) * 5000
        : Math.round((rotiTerjual * avgPrice) / 5000) * 5000;

    const modalKembalianAwal = daysAgo % 3 === 0 ? 200000 : 150000;
    const transferRatio = 0.34 + ((daysAgo % 4) * 0.03);
    const transfer =
      daysAgo === 1
        ? 610000
        : Math.round((targetOmzet * transferRatio) / 5000) * 5000;
    // uangCash = omzet - transfer - totalPengeluaran + modalKembalianAwal
    // Dijaga >= modalKembalianAwal agar realistis di laci kasir
    const rawCash = targetOmzet - transfer - totalPengeluaran + modalKembalianAwal;
    const uangCash =
      daysAgo === 1
        ? 1025000
        : Math.max(modalKembalianAwal + 25000, rawCash);

    const stokBahanTerhitung =
      daysAgo === 1
        ? [
            { nama: 'Beef', sisa: 2, dari: 6 },
            { nama: 'Sosis', sisa: 3, dari: 8 },
            { nama: 'Telur Ayam', sisa: 0, dari: 12 },
            { nama: 'Silverqueen', sisa: 0, dari: 10 },
            { nama: 'Keju Slice', sisa: 1, dari: 4 },
          ]
        : [
            { nama: 'Beef', sisa: (daysAgo % 5) + 1, dari: 6 },
            { nama: 'Sosis', sisa: (daysAgo % 6) + 1, dari: 8 },
            { nama: 'Telur Ayam', sisa: daysAgo % 4 === 0 ? 0 : (daysAgo % 8) + 2, dari: 12 },
            { nama: 'Silverqueen', sisa: daysAgo % 7 === 0 ? 0 : (daysAgo % 5) + 2, dari: 10 },
            { nama: 'Keju Slice', sisa: (daysAgo % 3) + 1, dari: 4 },
          ];

    const barangKosong =
      daysAgo === 1
        ? ['Nutella', 'Plastik Cup']
        : daysAgo % 4 === 0
        ? [EMPTY_TAG_POOL[daysAgo % EMPTY_TAG_POOL.length]]
        : daysAgo % 7 === 0
        ? ['Nutella', 'Box Kraft']
        : [];

    const noted =
      daysAgo === 1
        ? [
            { name: 'Coklat Crunchy', qty: 18, type: 'Terjual' },
            { name: 'Coklat Keju', qty: 14, type: 'Terjual' },
            { name: 'Paket Promo Malam', qty: 3, type: 'Terjual' },
            { name: 'Telur Ayam', qty: 2, type: 'Terpakai' },
            { name: 'Kantong Plastik Sedang', qty: 1, type: 'Perlengkapan' },
          ]
        : [
            {
              name: HISTORICAL_MENU_POOL[daysAgo % 6].name,
              qty: 10 + (daysAgo % 12),
              type: 'Terjual',
            },
            {
              name: daysAgo % 2 === 0 ? 'Telur Mayo' : 'Beef Mayo',
              qty: 6 + (daysAgo % 8),
              type: 'Terjual',
            },
            ...(daysAgo % 3 === 0
              ? [{ name: 'Keju Slice', qty: 2, type: 'Terpakai' }]
              : []),
            ...(daysAgo % 4 === 0
              ? [{ name: 'Tisu Kemasan', qty: 1, type: 'Perlengkapan' }]
              : []),
          ];

    notes.push({
      id: `dn-${dateStr}`,
      date: dateStr,
      rotiDibawa,
      rotiTerjual,
      sisaRoti,
      stokBahanTerhitung,
      barangKosong,
      noted,
      pengeluaran,
      uangCash,
      modalKembalianAwal,
      transfer,
      catatan:
        daysAgo === 1
          ? 'Ramai menjelang malam, Silverqueen dan Telur Ayam habis saat jam tutup.'
          : isSoldOut
          ? 'Roti habis terjual sebelum jam 21:00.'
          : isLossDay
          ? 'Belanja restok besar bahan baku dan selai bulanan.'
          : 'Operasional gerai berjalan lancar.',
      createdBy: 'Pemilik ROKKUS',
      updatedAt: `${dateStr}T21:15:00`,
    });
  }

  return notes.sort((a, b) => b.date.localeCompare(a.date));
}

export const initialDailyNotes = buildSeedDailyNotes();
