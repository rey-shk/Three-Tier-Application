from flask import Blueprint, current_app, jsonify

health_bp = Blueprint("health", __name__)


@health_bp.get("/api/health")
def health_check():
    """Report Flask API and MongoDB connection health."""
    client = current_app.extensions.get("mongo_client")
    db_status = "disconnected"
    status_code = 503

    if client is not None:
        try:
            client.admin.command("ping")
            db_status = "connected"
            status_code = 200
        except Exception as exc:
            return (
                jsonify(
                    {
                        "status": "degraded",
                        "database": db_status,
                        "error": str(exc),
                    }
                ),
                status_code,
            )

    return jsonify({"status": "ok", "database": db_status}), status_code
