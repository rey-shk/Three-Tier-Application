import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export default function BudgetModal({
  isOpen,
  budget,
  expenseCategories = [],
  onClose,
  onSave,
  submitting,
}) {
  const [monthlyLimit, setMonthlyLimit] = useState('3200');
  const [categoryLimits, setCategoryLimits] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setMonthlyLimit(String(budget?.monthlyLimit ?? 0));
    setCategoryLimits(budget?.categoryLimits || {});
  }, [isOpen, budget]);

  if (!isOpen) return null;

  const handleCategoryChange = (cat, value) => {
    setCategoryLimits((prev) => ({
      ...prev,
      [cat]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const parsedMonthly = Number(monthlyLimit || 0);
    if (!Number.isFinite(parsedMonthly) || parsedMonthly < 0) {
      setError('Monthly budget must be 0 or greater.');
      return;
    }

    const cleanedCategories = {};
    for (const [cat, val] of Object.entries(categoryLimits)) {
      if (val === '' || val === null || val === undefined) continue;
      const num = Number(val);
      if (!Number.isFinite(num) || num < 0) {
        setError(`Budget for ${cat} must be 0 or greater.`);
        return;
      }
      if (num > 0) cleanedCategories[cat] = num;
    }

    try {
      await onSave({
        monthlyLimit: parsedMonthly,
        categoryLimits: cleanedCategories,
      });
    } catch (err) {
      setError(err.message || 'Failed to update budgets.');
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="budget-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="budget-modal-title" className="panel-title">
            Monthly Budget Settings
          </h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="alert-banner" style={{ padding: '9px 12px' }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field full">
            <label htmlFor="overall-budget">Overall Monthly Expense Limit (USD)</label>
            <input
              id="overall-budget"
              className="input"
              type="number"
              min="0"
              step="10"
              value={monthlyLimit}
              onChange={(e) => setMonthlyLimit(e.target.value)}
            />
          </div>

          <div className="field full">
            <label>Category Limits (optional)</label>
          </div>

          {expenseCategories.slice(0, 8).map((cat) => (
            <div key={cat} className="field">
              <label htmlFor={`cat-budget-${cat}`}>{cat}</label>
              <input
                id={`cat-budget-${cat}`}
                className="input"
                type="number"
                min="0"
                step="5"
                placeholder="No limit"
                value={categoryLimits[cat] ?? ''}
                onChange={(e) => handleCategoryChange(cat, e.target.value)}
              />
            </div>
          ))}

          <div className="modal-footer field full" style={{ flexDirection: 'row' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Budgets'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
