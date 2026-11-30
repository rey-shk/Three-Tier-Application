import csv
import io
from flask import Blueprint, Response, jsonify, request
from pymongo import ASCENDING, DESCENDING
from db import get_db
from seed import get_sample_transactions
from validators import (
    ALL_CATEGORIES,
    EXPENSE_CATEGORIES,
    INCOME_CATEGORIES,
    PAYMENT_METHODS,
    build_transaction_query,
    parse_object_id,
    serialize_transaction,
    utc_now,
    validate_transaction_payload,
)

expenses_bp = Blueprint("expenses", __name__, url_prefix="/api/expenses")

SORT_FIELD_MAP = {
    "date": "date",
    "amount": "amount",
    "title": "title",
    "category": "category",
}


@expenses_bp.get("/meta")
def get_metadata():
    """Return supported categories and payment methods for UI forms and filters."""
    return jsonify(
        {
            "expenseCategories": list(EXPENSE_CATEGORIES),
            "incomeCategories": list(INCOME_CATEGORIES),
            "allCategories": list(ALL_CATEGORIES),
            "paymentMethods": list(PAYMENT_METHODS),
        }
    )


@expenses_bp.get("")
def list_expenses():
    """List transactions with filtering, sorting, and pagination."""
    db = get_db()
    try:
        query = build_transaction_query(request.args)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    sort_by = SORT_FIELD_MAP.get(request.args.get("sortBy", "date"), "date")
    order = ASCENDING if request.args.get("order", "desc").lower() == "asc" else DESCENDING

    try:
        page = max(1, int(request.args.get("page", 1)))
        limit = min(100, max(1, int(request.args.get("limit", 25))))
    except ValueError:
        return jsonify({"error": "'page' and 'limit' must be positive integers."}), 400

    collection = db["transactions"]
    total = collection.count_documents(query)
    skip = (page - 1) * limit

    cursor = (
        collection.find(query)
        .sort([(sort_by, order), ("created_at", DESCENDING)])
        .skip(skip)
        .limit(limit)
    )
    items = [serialize_transaction(doc) for doc in cursor]

    return jsonify(
        {
            "items": items,
            "pagination": {
                "page": page,
                "limit": limit,
                "total": total,
                "pages": max(1, (total + limit - 1) // limit),
            },
        }
    )


@expenses_bp.post("")
def create_expense():
    """Create a new expense or income transaction."""
    payload = request.get_json(silent=True)
    try:
        cleaned = validate_transaction_payload(payload, partial=False)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    now = utc_now()
    doc = {
        **cleaned,
        "created_at": now,
        "updated_at": now,
    }

    db = get_db()
    result = db["transactions"].insert_one(doc)
    created = db["transactions"].find_one({"_id": result.inserted_id})
    return jsonify(serialize_transaction(created)), 201


@expenses_bp.get("/export")
def export_expenses():
    """Export filtered transactions as a downloadable CSV file."""
    db = get_db()
    try:
        query = build_transaction_query(request.args)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    cursor = db["transactions"].find(query).sort([("date", DESCENDING), ("created_at", DESCENDING)])

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Title", "Type", "Category", "Amount", "Payment Method", "Notes"])
    for doc in cursor:
        writer.writerow(
            [
                doc.get("date", ""),
                doc.get("title", ""),
                doc.get("type", "expense"),
                doc.get("category", ""),
                f"{float(doc.get('amount', 0)):.2f}",
                doc.get("paymentMethod", ""),
                doc.get("notes", ""),
            ]
        )

    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=expenses_export.csv"},
    )


@expenses_bp.post("/seed")
def seed_expenses():
    """Populate sample transactions if requested (avoids duplicating unless force=true)."""
    db = get_db()
    force = request.args.get("force", "false").lower() == "true"
    existing_count = db["transactions"].count_documents({})

    if existing_count > 0 and not force:
        return jsonify({"inserted": 0, "message": "Transactions already exist."}), 200

    samples = get_sample_transactions()
    result = db["transactions"].insert_many(samples)
    return jsonify({"inserted": len(result.inserted_ids)}), 201


@expenses_bp.get("/<item_id>")
def get_expense(item_id):
    """Fetch a single transaction by ObjectId."""
    try:
        oid = parse_object_id(item_id)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    doc = get_db()["transactions"].find_one({"_id": oid})
    if not doc:
        return jsonify({"error": "Transaction not found."}), 404
    return jsonify(serialize_transaction(doc))


@expenses_bp.put("/<item_id>")
def update_expense(item_id):
    """Update an existing transaction by ObjectId."""
    try:
        oid = parse_object_id(item_id)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    payload = request.get_json(silent=True)
    try:
        cleaned = validate_transaction_payload(payload, partial=True)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    cleaned["updated_at"] = utc_now()
    db = get_db()
    result = db["transactions"].update_one({"_id": oid}, {"$set": cleaned})
    if result.matched_count == 0:
        return jsonify({"error": "Transaction not found."}), 404

    updated = db["transactions"].find_one({"_id": oid})
    return jsonify(serialize_transaction(updated))


@expenses_bp.delete("/<item_id>")
def delete_expense(item_id):
    """Delete a transaction by ObjectId."""
    try:
        oid = parse_object_id(item_id)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    result = get_db()["transactions"].delete_one({"_id": oid})
    if result.deleted_count == 0:
        return jsonify({"error": "Transaction not found."}), 404
    return jsonify({"deleted": True, "id": item_id})
