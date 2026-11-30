export const CATEGORY_COLORS = {
  'Food & Dining': '#f97316',
  Groceries: '#10b981',
  'Housing & Rent': '#6366f1',
  Utilities: '#06b6d4',
  Transportation: '#3b82f6',
  Healthcare: '#ec4899',
  Entertainment: '#a855f7',
  Shopping: '#eab308',
  Travel: '#14b8a6',
  Education: '#8b5cf6',
  Subscriptions: '#f43f5e',
  Salary: '#16a34a',
  Freelance: '#0ea5e9',
  Investments: '#22c55e',
  Bonus: '#84cc16',
  Refund: '#06b6d4',
  Gift: '#ec4899',
  Other: '#64748b',
};

export function getCategoryColor(category) {
  return CATEGORY_COLORS[category] || '#64748b';
}

export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthLabel(monthKey) {
  if (!monthKey || !monthKey.includes('-')) return monthKey;
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
  });
}

export function todayIso() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 10);
}
