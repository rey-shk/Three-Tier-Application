from collections import defaultdict
from datetime import date
from flask import Blueprint, jsonify, request
from db import get_db
from seed import DEFAULT_BUDGET
from validators import build_transaction_query, utc_now, validate_budget_payload

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api")


def _get_or_init_budget(db) -> dict:
    doc = db["budgets"].find_one({"key": "default"})
    if not doc:
        return {
            "monthlyLimit": DEFAULT_BUDGET["monthlyLimit"],
            "categoryLimits": dict(DEFAULT_BUDGET["categoryLimits"]),
        }
    return {
        "monthlyLimit": float(doc.get("monthlyLimit", 0)),
        "categoryLimits": {
            k: float(v) for k, v in (doc.get("categoryLimits") or {}).items()
        },
    }


@analytics_bp.get("/analytics/summary")
def get_summary():
    """Return KPIs, category breakdown, monthly trends, and current-month budget progress."""
    db = get_db()
    try:
        query = build_transaction_query(request.args)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    docs = list(db["transactions"].find(query))

    total_income = 0.0
    total_expense = 0.0
    expense_count = 0
    income_count = 0
    category_totals = defaultdict(float)
    monthly_map = defaultdict(lambda: {"income": 0.0, "expense": 0.0})

    for doc in docs:
        amount = float(doc.get("amount", 0))
        tx_type = doc.get("type", "expense")
        category = doc.get("category", "Other")
        tx_date = doc.get("date", "")
        month_key = tx_date[:7] if len(tx_date) >= 7 else "Unknown"

        if tx_type == "income":
            total_income += amount
            income_count += 1
            monthly_map[month_key]["income"] += amount
        else:
            total_expense += amount
            expense_count += 1
            category_totals[category] += amount
            monthly_map[month_key]["expense"] += amount

    category_breakdown = [
        {
            "category": cat,
            "amount": round(amt, 2),
            "percentage": round((amt / total_expense) * 100, 1) if total_expense > 0 else 0.0,
        }
        for cat, amt in sorted(category_totals.items(), key=lambda item: item[1], reverse=True)
    ]

    monthly_trend = [
        {
            "month": month,
            "income": round(vals["income"], 2),
            "expense": round(vals["expense"], 2),
            "net": round(vals["income"] - vals["expense"], 2),
        }
        for month, vals in sorted(monthly_map.items())
        if month != "Unknown"
    ][-6:]

    # Current calendar month spend for budget tracking (unfiltered by search/date)
    current_month_prefix = date.today().strftime("%Y-%m")
    current_month_docs = db["transactions"].find(
        {"type": "expense", "date": {"$regex": f"^{current_month_prefix}"}}
    )
    current_month_spend = 0.0
    current_month_by_cat = defaultdict(float)
    for doc in current_month_docs:
        amt = float(doc.get("amount", 0))
        current_month_spend += amt
        current_month_by_cat[doc.get("category", "Other")] += amt

    budget = _get_or_init_budget(db)
    monthly_limit = budget["monthlyLimit"]
    budget_used_pct = (
        round((current_month_spend / monthly_limit) * 100, 1) if monthly_limit > 0 else 0.0
    )

    category_budgets = []
    for cat, limit_amt in sorted(budget["categoryLimits"].items()):
        spent = round(current_month_by_cat.get(cat, 0.0), 2)
        category_budgets.append(
            {
                "category": cat,
                "limit": round(limit_amt, 2),
                "spent": spent,
                "percentage": round((spent / limit_amt) * 100, 1) if limit_amt > 0 else 0.0,
            }
        )

    return jsonify(
        {
            "totals": {
                "income": round(total_income, 2),
                "expense": round(total_expense, 2),
                "balance": round(total_income - total_expense, 2),
                "transactionCount": len(docs),
                "expenseCount": expense_count,
                "incomeCount": income_count,
                "avgExpense": round(total_expense / expense_count, 2) if expense_count else 0.0,
            },
            "categoryBreakdown": category_breakdown,
            "monthlyTrend": monthly_trend,
            "budget": {
                "month": current_month_prefix,
                "monthlyLimit": round(monthly_limit, 2),
                "currentMonthSpend": round(current_month_spend, 2),
                "usedPercentage": budget_used_pct,
                "categoryLimits": budget["categoryLimits"],
                "categoryProgress": category_budgets,
            },
        }
    )


@analytics_bp.get("/budgets")
def get_budgets():
    """Return configured monthly and per-category budget limits."""
    return jsonify(_get_or_init_budget(get_db()))


@analytics_bp.put("/budgets")
def update_budgets():
    """Create or update monthly and per-category budget limits."""
    payload = request.get_json(silent=True)
    try:
        cleaned = validate_budget_payload(payload)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    db = get_db()
    db["budgets"].update_one(
        {"key": "default"},
        {
            "$set": {
                "key": "default",
                "monthlyLimit": cleaned["monthlyLimit"],
                "categoryLimits": cleaned["categoryLimits"],
                "updated_at": utc_now(),
            }
        },
        upsert=True,
    )
    return jsonify(_get_or_init_budget(db))
