import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { todayIso } from '../utils/format';

export default function TransactionModal({
  isOpen,
  initialData,
  metadata,
  onClose,
  onSave,
  submitting,
}) {
  const [form, setForm] = useState({
    title: '',
    amount: '',
    type: 'expense',
    category: 'Food & Dining',
    date: todayIso(),
    paymentMethod: 'Card',
    notes: '',
  });
  const [error, setError] = useState('');

  const categoriesForType =
    form.type === 'income'
      ? metadata.incomeCategories || ['Salary', 'Other']
      : metadata.expenseCategories || ['Food & Dining', 'Other'];

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialData) {
      setForm({
        title: initialData.title || '',
        amount: String(initialData.amount ?? ''),
        type: initialData.type || 'expense',
        category: initialData.category || 'Other',
        date: initialData.date || todayIso(),
        paymentMethod: initialData.paymentMethod || 'Card',
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        title: '',
        amount: '',
        type: 'expense',
        category: metadata.expenseCategories?.[0] || 'Food & Dining',
        date: todayIso(),
        paymentMethod: metadata.paymentMethods?.[0] || 'Card',
        notes: '',
      });
    }
  }, [isOpen, initialData, metadata]);

  if (!isOpen) return null;

  const handleTypeChange = (nextType) => {
    const nextCats =
      nextType === 'income'
        ? metadata.incomeCategories || ['Salary']
        : metadata.expenseCategories || ['Food & Dining'];
    setForm((prev) => ({
      ...prev,
      type: nextType,
      category: nextCats.includes(prev.category) ? prev.category : nextCats[0],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const numericAmount = Number(form.amount);
    if (!form.title.trim()) {
      setError('Please enter a description/title.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }

    try {
      await onSave({
        ...form,
        title: form.title.trim(),
        amount: numericAmount,
        notes: form.notes.trim(),
      });
    } catch (err) {
      setError(err.message || 'Failed to save transaction.');
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="tx-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="tx-modal-title" className="panel-title">
            {initialData ? 'Edit Transaction' : 'New Transaction'}
          </h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="type-toggle">
          <button
            type="button"
            className={form.type === 'expense' ? 'active expense' : ''}
            onClick={() => handleTypeChange('expense')}
          >
            Expense
          </button>
          <button
            type="button"
            className={form.type === 'income' ? 'active income' : ''}
            onClick={() => handleTypeChange('income')}
          >
            Income
          </button>
        </div>

        {error && (
          <div className="alert-banner" style={{ padding: '9px 12px' }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field full">
            <label htmlFor="tx-title">Title *</label>
            <input
              id="tx-title"
              className="input"
              type="text"
              placeholder={form.type === 'expense' ? 'e.g., Trader Joe’s Groceries' : 'e.g., Monthly Salary'}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              maxLength={120}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="tx-amount">Amount (USD) *</label>
            <input
              id="tx-amount"
              className="input"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="tx-date">Date *</label>
            <input
              id="tx-date"
              className="input"
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="tx-category">Category *</label>
            <select
              id="tx-category"
              className="select"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {categoriesForType.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="tx-method">Payment Method</label>
            <select
              id="tx-method"
              className="select"
              value={form.paymentMethod}
              onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
            >
              {(metadata.paymentMethods || ['Card', 'Cash']).map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>

          <div className="field full">
            <label htmlFor="tx-notes">Notes (optional)</label>
            <textarea
              id="tx-notes"
              className="input"
              rows={2}
              placeholder="Any additional details..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              maxLength={500}
            />
          </div>

          <div className="modal-footer field full" style={{ flexDirection: 'row' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : initialData ? 'Save Changes' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
