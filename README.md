# LedgerFlow — Three-Tier Expense Tracker (React + Flask + MongoDB)

A full-stack three-tier personal finance and expense tracking application:

- **Presentation Tier (`frontend/`)**: React + Vite single-page dashboard with KPI cards, SVG category donut & monthly cashflow bar charts, filtering/sorting/pagination, transaction CRUD modals, budget tracking, and CSV export.
- **Application Tier (`backend/`)**: Python Flask REST API with input validation, analytics aggregation, budget management, CSV export, and health checks.
- **Data Tier (`MongoDB`)**: Document persistence in `transactions` and `budgets` collections with indexes on `date`, `category`, `type`, and `key`.

---

## Project Structure

```text
Three-Tier-Application-MongoDB/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── app.py
│   ├── config.py
│   ├── db.py
│   ├── seed.py
│   ├── validators.py
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── .env.example
│   ├── routes/
│   │   ├── analytics.py
│   │   ├── expenses.py
│   │   └── health.py
│   └── tests/
│       └── test_api.py
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── nginx.conf
    ├── Dockerfile
    ├── .env.example
    └── src/
        ├── App.jsx
        ├── api.js
        ├── main.jsx
        ├── styles.css
        ├── utils/format.js
        └── components/
            ├── BudgetModal.jsx
            ├── KpiCards.jsx
            ├── SpendingCharts.jsx
            ├── TransactionModal.jsx
            └── TransactionsTable.jsx
```

---

## Option 1: Run All Three Tiers with Docker Compose

```bash
docker compose up --build
```

- Frontend (Nginx): http://localhost:3000
- Backend API (Flask + Gunicorn): http://localhost:5000/api/health
- MongoDB: `mongodb://localhost:27017`

---

## Option 2: Run Locally for Development

### 1. Start MongoDB
Run MongoDB locally on port `27017` (or start only the database container):

```bash
docker compose up -d mongodb
```

### 2. Start Flask Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # or cp .env.example .env on macOS/Linux
python app.py
```

The API listens on `http://localhost:5000`.

Run backend tests:
```bash
pytest -v
```

### 3. Start React Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://localhost:5000`.

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Check API and MongoDB connectivity |
| `GET` | `/api/expenses/meta` | Supported categories and payment methods |
| `GET` | `/api/expenses` | List transactions (`search`, `type`, `category`, `startDate`, `endDate`, `sortBy`, `order`, `page`, `limit`) |
| `POST` | `/api/expenses` | Create a new expense or income transaction |
| `GET` | `/api/expenses/<id>` | Fetch a single transaction |
| `PUT` | `/api/expenses/<id>` | Update a transaction |
| `DELETE` | `/api/expenses/<id>` | Delete a transaction |
| `POST` | `/api/expenses/seed` | Populate sample transactions (`?force=true` to append even when non-empty) |
| `GET` | `/api/expenses/export` | Export filtered transactions as CSV |
| `GET` | `/api/analytics/summary` | KPIs, category breakdown, monthly trend, and budget progress |
| `GET` | `/api/budgets` | Fetch monthly and per-category budget limits |
| `PUT` | `/api/budgets` | Update monthly and per-category budget limits |
