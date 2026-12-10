import { USE_MOCK, apiRequest } from './apiClient';
import { mockStore } from './mockStore';

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const financeService = {
  async getMonthlyReport({ month } = {}) {
    if (USE_MOCK) return mockStore.getFinanceMonthlyReport({ month });

    const res = await apiRequest(`/finance/monthly-report${buildQuery({ month })}`);
    return res?.data || res;
  },
};
