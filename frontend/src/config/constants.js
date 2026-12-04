export const LOW_STOCK_THRESHOLD = 50;

export const ROLES = {
  PEMILIK: 'pemilik',
  MANAJER: 'manajer',
};

export const ROLE_LABELS = {
  [ROLES.PEMILIK]: 'Pemilik',
  [ROLES.MANAJER]: 'Manajer',
};

export const MENU_CATEGORIES = {
  ROTI_MANIS: 'Roti Manis',
  ROTI_ASIN: 'Roti Asin',
};

export const COOKING_METHODS = ['Kukus', 'Bakar'];

export const ENTRY_SESSIONS = ['Sesi 1', 'Sesi 2', 'Lainnya'];

export const TOPPING_STATUS = {
  AMAN: 'Aman',
  HAMPIR_HABIS: 'Hampir Habis',
  HABIS: 'Habis',
};

export const TOPPING_UNITS = ['gram', 'kg', 'pack', 'toples'];

export const DEMO_ACCOUNTS = [
  { username: 'pemilik', role: 'pemilik', name: 'Pemilik ROKKUS', title: 'Pemilik' },
  { username: 'manajer', role: 'manajer', name: 'Manajer Outlet', title: 'Manajer' },
];
