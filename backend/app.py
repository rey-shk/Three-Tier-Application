from flask import Flask, jsonify
from flask_cors import CORS
from pymongo.errors import PyMongoError
from config import Config
from db import init_db
from routes.analytics import analytics_bp
from routes.expenses import expenses_bp
from routes.health import health_bp


def create_app(test_config=None, mongo_client=None):
    """Application factory for the Expense Tracker Flask API."""
    app = Flask(__name__)
    app.config.from_object(Config)

    if test_config:
        app.config.update(test_config)

    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})
    init_db(app, client=mongo_client)

    app.register_blueprint(health_bp)
    app.register_blueprint(expenses_bp)
    app.register_blueprint(analytics_bp)

    @app.errorhandler(PyMongoError)
    def handle_mongo_error(err):
        return jsonify({"error": f"Database error: {err}"}), 503

    @app.errorhandler(404)
    def handle_not_found(_err):
        return jsonify({"error": "Endpoint not found."}), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(_err):
        return jsonify({"error": "Method not allowed."}), 405

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=app.config["PORT"], debug=app.config["DEBUG"])
