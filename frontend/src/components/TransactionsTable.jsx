import {
  ArrowUpDown,
  Download,
  Pencil,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { formatCurrency, formatDate, getCategoryColor } from '../utils/format';

export default function TransactionsTable({
  items,
  pagination,
  filters,
  metadata,
  loading,
  exportUrl,
  onFilterChange,
  onResetFilters,
  onPageChange,
  onEdit,
  onDelete,
  onSeed,
  seeding,
}) {
  const toggleSort = (field) => {
    if (filters.sortBy === field) {
      onFilterChange('order', filters.order === 'desc' ? 'asc' : 'desc');
    } else {
      onFilterChange('sortBy', field);
      onFilterChange('order', 'desc');
    }
  };

  return (
    <section className="card panel" aria-label="Transactions list">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Transactions</h2>
          <div className="panel-subtitle">
            {pagination.total} {pagination.total === 1 ? 'record' : 'records'} stored in MongoDB
          </div>
        </div>
        <div className="topbar-actions">
          <a className="btn btn-secondary" href={exportUrl}>
            <Download size={15} />
            Export CSV
          </a>
        </div>
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <Search size={15} />
          <input
            className="input"
            type="search"
            placeholder="Search title, category, or notes..."
            value={filters.search}
            onChange={(e) => onFilterChange('search', e.target.value)}
          />
        </div>

        <select
          className="select"
          value={filters.type}
          onChange={(e) => onFilterChange('type', e.target.value)}
          aria-label="Filter by type"
        >
          <option value="all">All Types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </select>

        <select
          className="select"
          value={filters.category}
          onChange={(e) => onFilterChange('category', e.target.value)}
          aria-label="Filter by category"
        >
          <option value="all">All Categories</option>
          {(metadata.allCategories || []).map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <input
          className="input"
          type="date"
          value={filters.startDate}
          onChange={(e) => onFilterChange('startDate', e.target.value)}
          aria-label="Start date"
          title="Start date"
        />
        <input
          className="input"
          type="date"
          value={filters.endDate}
          onChange={(e) => onFilterChange('endDate', e.target.value)}
          aria-label="End date"
          title="End date"
        />

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onResetFilters}
          title="Reset filters"
        >
          <RotateCcw size={15} />
          Reset
        </button>
      </div>

      {loading ? (
        <div className="empty-state">Loading transactions...</div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <div>No transactions match the current view.</div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onSeed}
            disabled={seeding}
          >
            <Sparkles size={15} />
            {seeding ? 'Populating...' : 'Load Sample Data'}
          </button>
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table className="tx-table">
              <thead>
                <tr>
                  <th>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => toggleSort('date')}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, border: 'none', cursor: 'pointer', padding: 0, fontWeight: 700, fontSize: '0.76rem', textTransform: 'uppercase' }}
                    >
                      Date <ArrowUpDown size={13} />
                    </button>
                  </th>
                  <th>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => toggleSort('title')}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, border: 'none', cursor: 'pointer', padding: 0, fontWeight: 700, fontSize: '0.76rem', textTransform: 'uppercase' }}
                    >
                      Description <ArrowUpDown size={13} />
                    </button>
                  </th>
                  <th>Category</th>
                  <th>Method</th>
                  <th>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => toggleSort('amount')}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, border: 'none', cursor: 'pointer', padding: 0, fontWeight: 700, fontSize: '0.76rem', textTransform: 'uppercase' }}
                    >
                      Amount <ArrowUpDown size={13} />
                    </button>
                  </th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td style={{ whiteSpace: 'nowrap', color: '#475569' }}>
                      {formatDate(item.date)}
                    </td>
                    <td>
                      <div className="tx-title">{item.title}</div>
                      {item.notes && <div className="tx-notes">{item.notes}</div>}
                    </td>
                    <td>
                      <span className="category-badge">
                        <span
                          className="legend-swatch"
                          style={{ background: getCategoryColor(item.category) }}
                        />
                        {item.category}
                      </span>
                    </td>
                    <td style={{ color: '#475569' }}>{item.paymentMethod}</td>
                    <td className={`amount-cell ${item.type}`}>
                      {item.type === 'income' ? '+' : '-'}
                      {formatCurrency(item.amount)}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => onEdit(item)}
                        aria-label={`Edit ${item.title}`}
                        title="Edit"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-danger-ghost"
                        onClick={() => onDelete(item)}
                        aria-label={`Delete ${item.title}`}
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pagination-bar">
            <span>
              Page {pagination.page} of {pagination.pages} ({pagination.total} total)
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={pagination.page <= 1}
                onClick={() => onPageChange(pagination.page - 1)}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={pagination.page >= pagination.pages}
                onClick={() => onPageChange(pagination.page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
