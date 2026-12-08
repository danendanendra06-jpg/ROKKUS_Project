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
  async getSummary({ from, to, group = 'day' } = {}) {
    if (USE_MOCK) return mockStore.getFinanceSummary({ from, to, group });

    const res = await apiRequest(
      `/finance/summary${buildQuery({ from, to, group })}`
    );
    return res?.data || res;
  },

  async getCashflow({ from, to, type = 'Semua', q = '', page = 1, limit = 10 } = {}) {
    if (USE_MOCK) {
      return mockStore.getFinanceCashflow({ from, to, type, q, page, limit });
    }

    const res = await apiRequest(
      `/finance/cashflow${buildQuery({
        from,
        to,
        type: type !== 'Semua' ? type : undefined,
        q,
        page,
        limit,
      })}`
    );
    return res?.data || res;
  },

  async getProfitLoss({ from, to } = {}) {
    if (USE_MOCK) return mockStore.getFinanceProfitLoss({ from, to });

    const res = await apiRequest(`/finance/profit-loss${buildQuery({ from, to })}`);
    return res?.data || res;
  },

  async getMonthlyReport({ month } = {}) {
    if (USE_MOCK) return mockStore.getFinanceMonthlyReport({ month });

    const res = await apiRequest(`/finance/monthly-report${buildQuery({ month })}`);
    return res?.data || res;
  },
};
