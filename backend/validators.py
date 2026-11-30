from datetime import datetime, timezone
import re
from bson import ObjectId
from bson.errors import InvalidId

VALID_TYPES = ("expense", "income")

EXPENSE_CATEGORIES = (
    "Food & Dining",
    "Groceries",
    "Housing & Rent",
    "Utilities",
    "Transportation",
    "Healthcare",
    "Entertainment",
    "Shopping",
    "Travel",
    "Education",
    "Subscriptions",
    "Other",
)

INCOME_CATEGORIES = (
    "Salary",
    "Freelance",
    "Investments",
    "Bonus",
    "Refund",
    "Gift",
    "Other",
)

ALL_CATEGORIES = tuple(dict.fromkeys(EXPENSE_CATEGORIES + INCOME_CATEGORIES))

PAYMENT_METHODS = (
    "Card",
    "Cash",
    "Bank Transfer",
    "UPI / Wallet",
    "Other",
)

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def parse_object_id(raw_id: str) -> ObjectId:
    """Validate and convert a string into a BSON ObjectId."""
    try:
        return ObjectId(raw_id)
    except (InvalidId, TypeError) as exc:
        raise ValueError("Invalid transaction ID format.") from exc


def validate_date_str(value: str, field_name: str = "date") -> str:
    """Validate a YYYY-MM-DD date string."""
    if not isinstance(value, str) or not DATE_RE.match(value.strip()):
        raise ValueError(f"'{field_name}' must be in YYYY-MM-DD format.")
    cleaned = value.strip()
    try:
        datetime.strptime(cleaned, "%Y-%m-%d")
    except ValueError as exc:
        raise ValueError(f"'{field_name}' is not a valid calendar date.") from exc
    return cleaned


def validate_transaction_payload(payload: dict, partial: bool = False) -> dict:
    """Validate and normalize transaction payload for creation or update."""
    if not isinstance(payload, dict):
        raise ValueError("Request body must be a JSON object.")

    required_fields = ("title", "amount", "category", "date")
    if not partial:
        missing = [f for f in required_fields if f not in payload or payload[f] in (None, "")]
        if missing:
            raise ValueError(f"Missing required fields: {', '.join(missing)}.")

    cleaned = {}

    if "title" in payload:
        title = str(payload["title"]).strip()
        if not title:
            raise ValueError("'title' cannot be empty.")
        if len(title) > 120:
            raise ValueError("'title' cannot exceed 120 characters.")
        cleaned["title"] = title

    if "amount" in payload:
        try:
            amount = round(float(payload["amount"]), 2)
        except (TypeError, ValueError) as exc:
            raise ValueError("'amount' must be a valid number.") from exc
        if amount <= 0:
            raise ValueError("'amount' must be greater than 0.")
        cleaned["amount"] = amount

    if "type" in payload:
        tx_type = str(payload["type"]).strip().lower()
        if tx_type not in VALID_TYPES:
            raise ValueError(f"'type' must be one of: {', '.join(VALID_TYPES)}.")
        cleaned["type"] = tx_type
    elif not partial:
        cleaned["type"] = "expense"

    if "category" in payload:
        category = str(payload["category"]).strip()
        if not category:
            raise ValueError("'category' cannot be empty.")
        if len(category) > 60:
            raise ValueError("'category' cannot exceed 60 characters.")
        cleaned["category"] = category

    if "date" in payload:
        cleaned["date"] = validate_date_str(payload["date"], "date")

    if "paymentMethod" in payload:
        method = str(payload["paymentMethod"]).strip() or "Card"
        cleaned["paymentMethod"] = method[:40]
    elif not partial:
        cleaned["paymentMethod"] = "Card"

    if "notes" in payload:
        notes = "" if payload["notes"] is None else str(payload["notes"]).strip()
        if len(notes) > 500:
            raise ValueError("'notes' cannot exceed 500 characters.")
        cleaned["notes"] = notes
    elif not partial:
        cleaned["notes"] = ""

    if partial and not cleaned:
        raise ValueError("No valid fields provided to update.")

    return cleaned


def validate_budget_payload(payload: dict) -> dict:
    """Validate and normalize monthly and per-category budget settings."""
    if not isinstance(payload, dict):
        raise ValueError("Request body must be a JSON object.")

    try:
        monthly_limit = round(float(payload.get("monthlyLimit", 0)), 2)
    except (TypeError, ValueError) as exc:
        raise ValueError("'monthlyLimit' must be a valid number.") from exc
    if monthly_limit < 0:
        raise ValueError("'monthlyLimit' cannot be negative.")

    raw_categories = payload.get("categoryLimits", {})
    if not isinstance(raw_categories, dict):
        raise ValueError("'categoryLimits' must be an object mapping category to amount.")

    category_limits = {}
    for cat, val in raw_categories.items():
        cat_name = str(cat).strip()
        if not cat_name:
            continue
        try:
            limit_val = round(float(val), 2)
        except (TypeError, ValueError) as exc:
            raise ValueError(f"Budget limit for '{cat_name}' must be a valid number.") from exc
        if limit_val < 0:
            raise ValueError(f"Budget limit for '{cat_name}' cannot be negative.")
        if limit_val > 0:
            category_limits[cat_name] = limit_val

    return {
        "monthlyLimit": monthly_limit,
        "categoryLimits": category_limits,
    }


def build_transaction_query(params) -> dict:
    """Build a MongoDB filter dict from query parameters."""
    query = {}

    tx_type = (params.get("type") or "").strip().lower()
    if tx_type in VALID_TYPES:
        query["type"] = tx_type

    category = (params.get("category") or "").strip()
    if category and category.lower() != "all":
        query["category"] = category

    payment_method = (params.get("paymentMethod") or "").strip()
    if payment_method and payment_method.lower() != "all":
        query["paymentMethod"] = payment_method

    start_date = (params.get("startDate") or "").strip()
    end_date = (params.get("endDate") or "").strip()
    date_filter = {}
    if start_date:
        date_filter["$gte"] = validate_date_str(start_date, "startDate")
    if end_date:
        date_filter["$lte"] = validate_date_str(end_date, "endDate")
    if date_filter:
        query["date"] = date_filter

    search = (params.get("search") or "").strip()
    if search:
        escaped = re.escape(search)
        query["$or"] = [
            {"title": {"$regex": escaped, "$options": "i"}},
            {"category": {"$regex": escaped, "$options": "i"}},
            {"notes": {"$regex": escaped, "$options": "i"}},
        ]

    return query


def serialize_transaction(doc: dict) -> dict:
    """Convert a MongoDB transaction document to a JSON-safe dictionary."""
    created_at = doc.get("created_at")
    updated_at = doc.get("updated_at")
    return {
        "id": str(doc["_id"]),
        "title": doc.get("title", ""),
        "amount": float(doc.get("amount", 0)),
        "type": doc.get("type", "expense"),
        "category": doc.get("category", "Other"),
        "date": doc.get("date", ""),
        "paymentMethod": doc.get("paymentMethod", "Card"),
        "notes": doc.get("notes", ""),
        "createdAt": created_at.isoformat() if hasattr(created_at, "isoformat") else created_at,
        "updatedAt": updated_at.isoformat() if hasattr(updated_at, "isoformat") else updated_at,
    }


def utc_now():
    """Return timezone-aware UTC timestamp."""
    return datetime.now(timezone.utc)
