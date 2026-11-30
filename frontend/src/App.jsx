import { useCallback, useEffect, useState } from 'react';
import { PiggyBank, Plus, Receipt, RefreshCw, Sparkles } from 'lucide-react';
import { api } from './api';
import BudgetModal from './components/BudgetModal';
import KpiCards from './components/KpiCards';
import SpendingCharts from './components/SpendingCharts';
import TransactionModal from './components/TransactionModal';
import TransactionsTable from './components/TransactionsTable';
import { formatCurrency } from './utils/format';

const DEFAULT_FILTERS = {
  search: '',
  type: 'all',
  category: 'all',
  startDate: '',
  endDate: '',
  sortBy: 'date',
  order: 'desc',
  page: 1,
  limit: 12,
};

export default function App() {
  const [health, setHealth] = useState({ status: 'checking', database: 'checking' });
  const [metadata, setMetadata] = useState({
    expenseCategories: [],
    incomeCategories: [],
    allCategories: [],
    paymentMethods: [],
  });
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, pages: 1 });
  const [summary, setSummary] = useState({
    totals: {},
    categoryBreakdown: [],
    monthlyTrend: [],
    budget: {},
  });
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3200);
  }, []);

  const loadMetadataAndHealth = useCallback(async () => {
    try {
      const [healthRes, metaRes] = await Promise.all([api.getHealth(), api.getMetadata()]);
      setHealth(healthRes);
      setMetadata(metaRes);
    } catch (err) {
      setHealth({ status: 'degraded', database: 'disconnected' });
      setApiError(err.message || 'Unable to connect to the Flask API.');
    }
  }, []);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const summaryParams = {
        search: filters.search,
        type: filters.type,
        category: filters.category,
        startDate: filters.startDate,
        endDate: filters.endDate,
      };
      const [listRes, summaryRes, healthRes] = await Promise.all([
        api.listExpenses(filters),
        api.getSummary(summaryParams),
        api.getHealth().catch(() => ({ status: 'degraded', database: 'disconnected' })),
      ]);
      setTransactions(listRes.items || []);
      setPagination(listRes.pagination || { page: 1, limit: 12, total: 0, pages: 1 });
      setSummary(summaryRes);
      setHealth(healthRes);
    } catch (err) {
      setApiError(err.message || 'Failed to load data from server.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadMetadataAndHealth();
  }, [loadMetadataAndHealth]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboardData();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadDashboardData]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? value : 1,
    }));
  };

  const handleSaveTransaction = async (payload) => {
    setSubmitting(true);
    try {
      if (editingTx) {
        await api.updateExpense(editingTx.id, payload);
        showToast('Transaction updated.');
      } else {
        await api.createExpense(payload);
        showToast('Transaction added.');
      }
      setTxModalOpen(false);
      setEditingTx(null);
      await loadDashboardData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTransaction = async (item) => {
    if (!window.confirm(`Delete "${item.title}" (${formatCurrency(item.amount)})?`)) {
      return;
    }
    try {
      await api.deleteExpense(item.id);
      showToast('Transaction deleted.');
      await loadDashboardData();
    } catch (err) {
      showToast(err.message || 'Delete failed.', 'error');
    }
  };

  const handleSaveBudget = async (payload) => {
    setSubmitting(true);
    try {
      await api.updateBudgets(payload);
      setBudgetModalOpen(false);
      showToast('Monthly budgets updated.');
      await loadDashboardData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSeedData = async () => {
    setSeeding(true);
    try {
      const res = await api.seedExpenses();
      if (res.inserted > 0) {
        showToast(`Added ${res.inserted} sample transactions.`);
      } else {
        showToast(res.message || 'Database already contains transactions.');
      }
      await loadDashboardData();
    } catch (err) {
      showToast(err.message || 'Failed to seed data.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const dbConnected = health.database === 'connected';
  const categoryProgress = summary.budget?.categoryProgress || [];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <Receipt size={20} />
            </div>
            <div>
              <div className="brand-title">LedgerFlow</div>
              <div className="brand-subtitle">React • Flask • MongoDB Expense Tracker</div>
            </div>
          </div>

          <div className="topbar-actions">
            <span className={`status-pill ${dbConnected ? 'connected' : 'disconnected'}`}>
              <span className="status-dot" />
              MongoDB {dbConnected ? 'Connected' : 'Disconnected'}
            </span>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleSeedData}
              disabled={seeding}
              title="Populate sample transactions when empty"
            >
              <Sparkles size={15} />
              Sample Data
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setBudgetModalOpen(true)}
            >
              <PiggyBank size={15} />
              Budgets
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingTx(null);
                setTxModalOpen(true);
              }}
            >
              <Plus size={16} />
              Add Transaction
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">
        {apiError && (
          <div className="alert-banner" role="alert">
            <span>{apiError}</span>
            <button type="button" className="btn btn-secondary" onClick={loadDashboardData}>
              <RefreshCw size={14} />
              Retry
            </button>
          </div>
        )}

        <KpiCards
          totals={summary.totals}
          budget={summary.budget}
          onOpenBudget={() => setBudgetModalOpen(true)}
        />

        <SpendingCharts
          categoryBreakdown={summary.categoryBreakdown}
          monthlyTrend={summary.monthlyTrend}
          totalExpense={summary.totals?.expense ?? 0}
        />

        {categoryProgress.length > 0 && (
          <section className="card panel" aria-label="Category budgets">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Category Budget Watch ({summary.budget?.month})</h2>
                <div className="panel-subtitle">Current month spending against configured limits</div>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setBudgetModalOpen(true)}
              >
                Adjust Limits
              </button>
            </div>
            <div className="budget-chips">
              {categoryProgress.map((item) => {
                const color =
                  item.percentage >= 100
                    ? '#e11d48'
                    : item.percentage >= 80
                    ? '#d97706'
                    : '#4f46e5';
                return (
                  <div key={item.category} className="budget-chip">
                    <div className="budget-chip-top">
                      <span>{item.category}</span>
                      <span>{item.percentage}%</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min(100, item.percentage)}%`,
                          background: color,
                        }}
                      />
                    </div>
                    <div className="kpi-sub">
                      {formatCurrency(item.spent)} of {formatCurrency(item.limit)}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <TransactionsTable
          items={transactions}
          pagination={pagination}
          filters={filters}
          metadata={metadata}
          loading={loading}
          exportUrl={api.getExportUrl(filters)}
          onFilterChange={handleFilterChange}
          onResetFilters={() => setFilters(DEFAULT_FILTERS)}
          onPageChange={(page) => handleFilterChange('page', page)}
          onEdit={(item) => {
            setEditingTx(item);
            setTxModalOpen(true);
          }}
          onDelete={handleDeleteTransaction}
          onSeed={handleSeedData}
          seeding={seeding}
        />
      </main>

      <TransactionModal
        isOpen={txModalOpen}
        initialData={editingTx}
        metadata={metadata}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
        submitting={submitting}
      />

      <BudgetModal
        isOpen={budgetModalOpen}
        budget={summary.budget}
        expenseCategories={metadata.expenseCategories}
        onClose={() => setBudgetModalOpen(false)}
        onSave={handleSaveBudget}
        submitting={submitting}
      />

      {toast && <div className={`toast ${toast.type === 'error' ? 'error' : ''}`}>{toast.message}</div>}
    </div>
  );
}
