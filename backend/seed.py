from datetime import date, timedelta
from validators import utc_now


def get_sample_transactions():
    """Generate realistic sample transactions relative to today's date."""
    today = date.today()
    now = utc_now()

    def days_ago(n: int) -> str:
        return (today - timedelta(days=n)).isoformat()

    entries = [
        ("Monthly Salary", 5400.00, "income", "Salary", days_ago(24), "Bank Transfer", "Primary paycheck"),
        ("Apartment Rent", 1650.00, "expense", "Housing & Rent", days_ago(23), "Bank Transfer", "Monthly lease payment"),
        ("Whole Foods Market", 142.80, "expense", "Groceries", days_ago(20), "Card", "Weekly groceries & produce"),
        ("Electric & Water Bill", 118.45, "expense", "Utilities", days_ago(18), "Bank Transfer", "Monthly utility statement"),
        ("Freelance UI Audit", 850.00, "income", "Freelance", days_ago(15), "Bank Transfer", "Design consultation"),
        ("City Metro Pass", 65.00, "expense", "Transportation", days_ago(14), "UPI / Wallet", "Monthly transit pass"),
        ("Cloud & Streaming Bundle", 34.99, "expense", "Subscriptions", days_ago(12), "Card", "Music & cloud storage"),
        ("Sushi Bistro Dinner", 68.50, "expense", "Food & Dining", days_ago(10), "Card", "Dinner with friends"),
        ("Pharmacy & Checkup", 48.20, "expense", "Healthcare", days_ago(8), "Card", "Prescription refill"),
        ("Running Shoes", 129.00, "expense", "Shopping", days_ago(6), "Card", "Weekend gear"),
        ("Trader Joe's Run", 96.35, "expense", "Groceries", days_ago(4), "Card", "Pantry restock"),
        ("Dividend Payout", 145.60, "income", "Investments", days_ago(3), "Bank Transfer", "Quarterly ETF dividend"),
        ("Coffee & Bakery", 14.75, "expense", "Food & Dining", days_ago(2), "Cash", "Morning espresso & pastry"),
        ("Movie Night Tickets", 32.00, "expense", "Entertainment", days_ago(1), "UPI / Wallet", "IMAX tickets"),
    ]

    return [
        {
            "title": title,
            "amount": amount,
            "type": tx_type,
            "category": category,
            "date": tx_date,
            "paymentMethod": method,
            "notes": notes,
            "created_at": now,
            "updated_at": now,
        }
        for title, amount, tx_type, category, tx_date, method, notes in entries
    ]


DEFAULT_BUDGET = {
    "key": "default",
    "monthlyLimit": 3200.00,
    "categoryLimits": {
        "Housing & Rent": 1700.00,
        "Groceries": 400.00,
        "Food & Dining": 250.00,
        "Transportation": 150.00,
        "Entertainment": 150.00,
    },
}
