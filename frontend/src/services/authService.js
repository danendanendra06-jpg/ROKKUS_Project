import { USE_MOCK, apiRequest } from './apiClient';
import { DEMO_ACCOUNTS } from '../config/constants';

const AUTH_STORAGE_KEY = 'rokkus_auth_user';

const normalizeUser = (rawUser, token) => {
  const normalizedRole = rawUser.role;

  return {
    id: rawUser.id,
    username: rawUser.username,
    name: rawUser.nama || rawUser.name || rawUser.username,
    role: normalizedRole,
    title:
      rawUser.title ||
      (normalizedRole === 'manajer' ? 'Manajer' : 'Pemilik'),
    token: token || rawUser.token || '',
  };
};

export const authService = {
  async login({ username, password }) {
    if (!username || !username.trim()) {
      throw new Error('Username wajib diisi');
    }
    if (!password || !password.trim()) {
      throw new Error('Password wajib diisi');
    }

    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 500));

      const cleanUser = username.trim().toLowerCase();
      const account = DEMO_ACCOUNTS.find((acc) => acc.username === cleanUser);

      if (!account || password.length < 4) {
        throw new Error('Username atau password salah. Silakan coba lagi.');
      }

      const userData = normalizeUser(account, `mock-token-${Date.now()}`);
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userData));
      return userData;
    }

    // Real API mode: buka bungkusan response.data dari backend
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: username.trim(), password }),
    });

    const payload = response?.data || response;
    const rawUser = payload?.user;
    const token = payload?.token;

    if (!rawUser || !rawUser.role) {
      throw new Error(
        response?.message || 'Format respons login dari server tidak valid'
      );
    }

    const userData = normalizeUser(rawUser, token);

    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userData));
    if (token) {
      localStorage.setItem('rokkus_token', token);
    }
    return userData;
  },

  async logout() {
    if (USE_MOCK) {
      await new Promise((resolve) => setTimeout(resolve, 200));
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem('rokkus_token');
      return { success: true };
    }

    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Abaikan jika backend belum menyediakan endpoint /auth/logout (JWT stateless)
    } finally {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem('rokkus_token');
    }
    return { success: true };
  },

  getCurrentUser() {
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },
};