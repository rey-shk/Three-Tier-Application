import { formatCurrency, formatMonthLabel, getCategoryColor } from '../utils/format';

export default function SpendingCharts({ categoryBreakdown = [], monthlyTrend = [], totalExpense = 0 }) {
  // Donut chart geometry
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  const maxMonthlyVal = Math.max(
    1,
    ...monthlyTrend.flatMap((m) => [m.income, m.expense])
  );

  return (
    <section className="charts-grid" aria-label="Spending analytics">
      <div className="card panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Expenses by Category</h2>
            <div className="panel-subtitle">Distribution across filtered expenses</div>
          </div>
        </div>

        {categoryBreakdown.length === 0 ? (
          <div className="empty-state" style={{ padding: '28px 12px' }}>
            <span>No expense data available for the selected filters.</span>
          </div>
        ) : (
          <div className="donut-layout">
            <div className="donut-wrap">
              <svg viewBox="0 0 180 180" width="180" height="180" role="img" aria-label="Category breakdown donut chart">
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="22"
                />
                {categoryBreakdown.map((item) => {
                  const fraction = totalExpense > 0 ? item.amount / totalExpense : 0;
                  const dash = fraction * circumference;
                  const strokeDasharray = `${dash} ${circumference - dash}`;
                  const strokeDashoffset = -cumulativeOffset;
                  cumulativeOffset += dash;
                  return (
                    <circle
                      key={item.category}
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="none"
                      stroke={getCategoryColor(item.category)}
                      strokeWidth="22"
                      strokeDasharray={strokeDasharray}
                      strokeDashoffset={strokeDashoffset}
                      transform="rotate(-90 90 90)"
                    >
                      <title>{`${item.category}: ${formatCurrency(item.amount)} (${item.percentage}%)`}</title>
                    </circle>
                  );
                })}
              </svg>
              <div className="donut-center">
                <span className="donut-center-label">Spent</span>
                <span className="donut-center-value">{formatCurrency(totalExpense)}</span>
              </div>
            </div>

            <div className="legend-list">
              {categoryBreakdown.map((item) => (
                <div key={item.category} className="legend-item">
                  <div className="legend-left">
                    <span
                      className="legend-swatch"
                      style={{ background: getCategoryColor(item.category) }}
                    />
                    <span className="legend-name">{item.category}</span>
                  </div>
                  <span className="legend-val">
                    {formatCurrency(item.amount)} ({item.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="card panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Monthly Cashflow</h2>
            <div className="panel-subtitle">Income vs. expenses (up to 6 months)</div>
          </div>
          <div className="bar-legend">
            <span className="bar-legend-item">
              <span className="legend-swatch" style={{ background: '#10b981' }} />
              Income
            </span>
            <span className="bar-legend-item">
              <span className="legend-swatch" style={{ background: '#f43f5e' }} />
              Expense
            </span>
          </div>
        </div>

        {monthlyTrend.length === 0 ? (
          <div className="empty-state" style={{ padding: '28px 12px' }}>
            <span>Add transactions to see your monthly cashflow trend.</span>
          </div>
        ) : (
          <div className="bar-chart-wrap">
            <svg
              viewBox="0 0 520 205"
              width="100%"
              height="205"
              role="img"
              aria-label="Monthly income and expense bar chart"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 165 - ratio * 140;
                return (
                  <line
                    key={ratio}
                    x1="10"
                    y1={y}
                    x2="510"
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                );
              })}

              {monthlyTrend.map((m, idx) => {
                const slotWidth = 500 / monthlyTrend.length;
                const centerX = 10 + idx * slotWidth + slotWidth / 2;
                const barWidth = Math.min(24, Math.max(12, slotWidth * 0.26));
                const incomeH = (m.income / maxMonthlyVal) * 140;
                const expenseH = (m.expense / maxMonthlyVal) * 140;

                return (
                  <g key={m.month}>
                    <rect
                      x={centerX - barWidth - 3}
                      y={165 - incomeH}
                      width={barWidth}
                      height={Math.max(2, incomeH)}
                      rx="5"
                      fill="#10b981"
                    >
                      <title>{`${formatMonthLabel(m.month)} Income: ${formatCurrency(m.income)}`}</title>
                    </rect>
                    <rect
                      x={centerX + 3}
                      y={165 - expenseH}
                      width={barWidth}
                      height={Math.max(2, expenseH)}
                      rx="5"
                      fill="#f43f5e"
                    >
                      <title>{`${formatMonthLabel(m.month)} Expense: ${formatCurrency(m.expense)}`}</title>
                    </rect>
                    <text
                      x={centerX}
                      y="188"
                      textAnchor="middle"
                      fontSize="12"
                      fill="#64748b"
                      fontWeight="600"
                    >
                      {formatMonthLabel(m.month)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>
    </section>
  );
}
