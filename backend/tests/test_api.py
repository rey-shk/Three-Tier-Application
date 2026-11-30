import mongomock
import pytest
from app import create_app


@pytest.fixture()
def client():
    mock_mongo = mongomock.MongoClient()
    app = create_app(
        test_config={"TESTING": True, "MONGO_DB_NAME": "expense_tracker_test"},
        mongo_client=mock_mongo,
    )
    with app.test_client() as test_client:
        yield test_client


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"


def test_crud_expense_lifecycle(client):
    # Create
    create_res = client.post(
        "/api/expenses",
        json={
            "title": "Team Lunch",
            "amount": 45.5,
            "type": "expense",
            "category": "Food & Dining",
            "date": "2026-11-20",
            "paymentMethod": "Card",
            "notes": "Burgers and drinks",
        },
    )
    assert create_res.status_code == 201
    created = create_res.get_json()
    assert created["title"] == "Team Lunch"
    assert created["amount"] == 45.5
    item_id = created["id"]

    # Read single
    get_res = client.get(f"/api/expenses/{item_id}")
    assert get_res.status_code == 200
    assert get_res.get_json()["notes"] == "Burgers and drinks"

    # Update
    put_res = client.put(
        f"/api/expenses/{item_id}",
        json={"amount": 52.75, "title": "Team Lunch & Dessert"},
    )
    assert put_res.status_code == 200
    assert put_res.get_json()["amount"] == 52.75
    assert put_res.get_json()["title"] == "Team Lunch & Dessert"

    # List
    list_res = client.get("/api/expenses")
    assert list_res.status_code == 200
    list_data = list_res.get_json()
    assert list_data["pagination"]["total"] == 1
    assert list_data["items"][0]["id"] == item_id

    # Delete
    del_res = client.delete(f"/api/expenses/{item_id}")
    assert del_res.status_code == 200
    assert del_res.get_json()["deleted"] is True

    # Confirm deleted
    assert client.get(f"/api/expenses/{item_id}").status_code == 404


def test_validation_errors(client):
    assert client.post("/api/expenses", json={"title": "Missing fields"}).status_code == 400
    assert (
        client.post(
            "/api/expenses",
            json={"title": "Bad amount", "amount": -10, "category": "Other", "date": "2026-11-20"},
        ).status_code
        == 400
    )
    assert (
        client.post(
            "/api/expenses",
            json={"title": "Bad date", "amount": 10, "category": "Other", "date": "20-11-2026"},
        ).status_code
        == 400
    )
    assert client.get("/api/expenses/not-a-valid-object-id").status_code == 400


def test_filtering_and_analytics_summary(client):
    entries = [
        {"title": "Salary", "amount": 3000, "type": "income", "category": "Salary", "date": "2026-11-01"},
        {"title": "Groceries", "amount": 120.25, "type": "expense", "category": "Groceries", "date": "2026-11-05"},
        {"title": "Coffee", "amount": 9.75, "type": "expense", "category": "Food & Dining", "date": "2026-11-10"},
    ]
    for entry in entries:
        assert client.post("/api/expenses", json=entry).status_code == 201

    # Filter by category
    filtered = client.get("/api/expenses?category=Groceries").get_json()
    assert filtered["pagination"]["total"] == 1
    assert filtered["items"][0]["title"] == "Groceries"

    # Search
    searched = client.get("/api/expenses?search=coffee").get_json()
    assert searched["pagination"]["total"] == 1

    # Summary
    summary = client.get("/api/analytics/summary").get_json()
    assert summary["totals"]["income"] == 3000.0
    assert summary["totals"]["expense"] == 130.0
    assert summary["totals"]["balance"] == 2870.0
    assert len(summary["categoryBreakdown"]) == 2
    assert summary["monthlyTrend"][-1]["month"] == "2026-11"


def test_budgets_and_seed_and_export(client):
    # Seed
    seed_res = client.post("/api/expenses/seed")
    assert seed_res.status_code == 201
    assert seed_res.get_json()["inserted"] > 0

    # Idempotent seed without force
    second_seed = client.post("/api/expenses/seed")
    assert second_seed.status_code == 200
    assert second_seed.get_json()["inserted"] == 0

    # Update budgets
    budget_res = client.put(
        "/api/budgets",
        json={"monthlyLimit": 2500, "categoryLimits": {"Groceries": 350}},
    )
    assert budget_res.status_code == 200
    assert budget_res.get_json()["monthlyLimit"] == 2500.0
    assert budget_res.get_json()["categoryLimits"]["Groceries"] == 350.0

    # CSV export
    export_res = client.get("/api/expenses/export")
    assert export_res.status_code == 200
    assert export_res.mimetype == "text/csv"
    assert "Date,Title,Type,Category,Amount,Payment Method,Notes" in export_res.get_data(as_text=True)
