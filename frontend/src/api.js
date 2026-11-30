const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const isJson = (response.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const message =
      typeof data === 'object' && data !== null && data.error
        ? data.error
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data;
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      sp.set(key, String(value));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  getHealth: () => request('/api/health'),
  getMetadata: () => request('/api/expenses/meta'),
  listExpenses: (params) => request(`/api/expenses${buildQuery(params)}`),
  createExpense: (payload) =>
    request('/api/expenses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateExpense: (id, payload) =>
    request(`/api/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteExpense: (id) =>
    request(`/api/expenses/${id}`, {
      method: 'DELETE',
    }),
  seedExpenses: () =>
    request('/api/expenses/seed', {
      method: 'POST',
    }),
  getSummary: (params) => request(`/api/analytics/summary${buildQuery(params)}`),
  getBudgets: () => request('/api/budgets'),
  updateBudgets: (payload) =>
    request('/api/budgets', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getExportUrl: (params) => `${API_BASE}/api/expenses/export${buildQuery(params)}`,
};
