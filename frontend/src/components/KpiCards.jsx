import { ArrowDownRight, ArrowUpRight, PiggyBank, Wallet } from 'lucide-react';
import { formatCurrency } from '../utils/format';

export default function KpiCards({ totals, budget, onOpenBudget }) {
  const balance = totals?.balance ?? 0;
  const income = totals?.income ?? 0;
  const expense = totals?.expense ?? 0;
  const usedPct = budget?.usedPercentage ?? 0;
  const limit = budget?.monthlyLimit ?? 0;
  const monthSpend = budget?.currentMonthSpend ?? 0;

  const progressColor =
    usedPct >= 100 ? '#e11d48' : usedPct >= 80 ? '#d97706' : '#059669';

  return (
    <section className="kpi-grid" aria-label="Financial overview">
      <div className="card kpi-card">
        <div className="kpi-header">
          <span>Net Balance</span>
          <span className="kpi-icon indigo">
            <Wallet size={18} />
          </span>
        </div>
        <div className="kpi-value" style={{ color: balance < 0 ? '#e11d48' : undefined }}>
          {formatCurrency(balance)}
        </div>
        <div className="kpi-sub">
          Across {totals?.transactionCount ?? 0} filtered transactions
        </div>
      </div>

      <div className="card kpi-card">
        <div className="kpi-header">
          <span>Total Income</span>
          <span className="kpi-icon emerald">
            <ArrowUpRight size={18} />
          </span>
        </div>
        <div className="kpi-value" style={{ color: '#059669' }}>
          {formatCurrency(income)}
        </div>
        <div className="kpi-sub">
          {totals?.incomeCount ?? 0} income {totals?.incomeCount === 1 ? 'entry' : 'entries'}
        </div>
      </div>

      <div className="card kpi-card">
        <div className="kpi-header">
          <span>Total Expenses</span>
          <span className="kpi-icon rose">
            <ArrowDownRight size={18} />
          </span>
        </div>
        <div className="kpi-value" style={{ color: '#e11d48' }}>
          {formatCurrency(expense)}
        </div>
        <div className="kpi-sub">
          Avg {formatCurrency(totals?.avgExpense ?? 0)} across {totals?.expenseCount ?? 0} expenses
        </div>
      </div>

      <div className="card kpi-card">
        <div className="kpi-header">
          <span>Monthly Budget ({budget?.month || 'Current'})</span>
          <button
            type="button"
            className="btn-ghost"
            onClick={onOpenBudget}
            title="Edit monthly budget"
            style={{ border: 'none', borderRadius: 8, cursor: 'pointer' }}
          >
            <span className="kpi-icon amber">
              <PiggyBank size={18} />
            </span>
          </button>
        </div>
        <div className="kpi-value">{limit > 0 ? `${usedPct}%` : 'No Limit'}</div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${Math.min(100, limit > 0 ? usedPct : 0)}%`,
              background: progressColor,
            }}
          />
        </div>
        <div className="kpi-sub">
          {formatCurrency(monthSpend)} spent {limit > 0 ? `of ${formatCurrency(limit)}` : ''}
        </div>
      </div>
    </section>
  );
}
