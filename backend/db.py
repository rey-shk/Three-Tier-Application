from flask import current_app
from pymongo import ASCENDING, DESCENDING, MongoClient


def init_db(app, client=None):
    """Initialize MongoDB client, database handle, and collection indexes."""
    if client is None:
        client = MongoClient(
            app.config["MONGO_URI"],
            serverSelectionTimeoutMS=5000,
        )

    db = client[app.config["MONGO_DB_NAME"]]
    app.extensions["mongo_client"] = client
    app.extensions["mongo_db"] = db

    try:
        transactions = db["transactions"]
        transactions.create_index([("date", DESCENDING), ("created_at", DESCENDING)])
        transactions.create_index([("category", ASCENDING)])
        transactions.create_index([("type", ASCENDING)])

        budgets = db["budgets"]
        budgets.create_index([("key", ASCENDING)], unique=True)
    except Exception:
        # Defer connection failures to request/health-check time so the app still boots.
        pass

    return db


def get_db():
    """Return the active MongoDB database instance from the current Flask app."""
    return current_app.extensions["mongo_db"]
