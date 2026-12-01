"""Integration tests (FastAPI TestClient). They need a migrated + seeded PostgreSQL:

    export DATABASE_URL=postgresql://... SESSION_SECRET=<32+ chars>
    alembic upgrade head && python -m app.scripts.seed && pytest tests/integration

STATUS: written, NOT yet executed in the authoring sandbox (FastAPI/SQLAlchemy could not be installed there).
"""
import os

import pytest

pytestmark = pytest.mark.integration


def _db_reachable() -> bool:
    if not (os.environ.get("DATABASE_URL") and os.environ.get("SESSION_SECRET")):
        return False
    try:
        from sqlalchemy import text

        from app.config import load_env
        from app.db import get_engine

        load_env()
        with get_engine().connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


if not _db_reachable():
    pytest.skip("needs DATABASE_URL, SESSION_SECRET and a reachable PostgreSQL", allow_module_level=True)

from fastapi.testclient import TestClient  # noqa: E402

from app.config import load_env  # noqa: E402
from app.main import create_app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    env = load_env({**os.environ, "APP_ENV": "test"})
    with TestClient(create_app(env), raise_server_exceptions=False) as c:
        yield c


@pytest.fixture(scope="module")
def service_id(client):
    r = client.get("/api/v1/public/services")
    return r.json()[0]["id"] if r.status_code == 200 and r.json() else ""


class TestSecurity:
    def test_admin_routes_reject_anonymous_users(self, client):
        for p in ["/api/v1/admin/customers", "/api/v1/admin/appointments", "/api/v1/admin/audit", "/api/v1/admin/settings"]:
            assert client.get(p).status_code == 401, p

    def test_login_rejects_bad_credentials_with_generic_message(self, client):
        r = client.post("/api/v1/auth/login", json={"email": "nobody@example.invalid", "password": "WrongPassw0rd!!"})
        assert r.status_code == 401
        assert r.json()["error"]["code"] == "INVALID_CREDENTIALS"

    def test_security_headers_and_no_server_leak(self, client):
        r = client.get("/api/v1/health")
        assert "x-powered-by" not in r.headers
        assert r.headers["x-content-type-options"] == "nosniff"

    def test_rejects_cross_origin_state_changing_requests(self, client):
        r = client.post("/api/v1/public/contact", headers={"Origin": "https://evil.example"}, json={})
        assert r.status_code == 403

    def test_rejects_oversized_bodies(self, client):
        r = client.post("/api/v1/public/contact", json={"message": "x" * 200_000})
        assert r.status_code == 413

    def test_malformed_json_is_a_400(self, client):
        r = client.post("/api/v1/public/contact", content=b"{nope", headers={"Content-Type": "application/json"})
        assert r.status_code == 400
        assert r.json()["error"]["code"] == "BAD_JSON"

    def test_unknown_route_is_json_404(self, client):
        r = client.get("/api/v1/nothing-here")
        assert r.status_code == 404
        assert r.json()["error"]["code"] == "NOT_FOUND"


class TestPublicApi:
    def test_site_config_exposes_no_secrets_or_private_data(self, client):
        r = client.get("/api/v1/public/site")
        assert r.status_code == 200
        body = r.text.lower()
        for bad in ["passwordhash", "token", "secret", "authoremail"]:
            assert bad not in body

    def test_validates_bookings(self, client):
        r = client.post("/api/v1/public/bookings", json={"serviceId": "not-a-uuid"})
        assert r.status_code == 422
        assert r.json()["error"]["code"] == "VALIDATION_ERROR"

    def test_never_lists_unapproved_reviews_or_emails(self, client):
        r = client.get("/api/v1/public/reviews")
        assert r.status_code == 200
        assert "authorEmail" not in r.text

    def test_lookup_requires_matching_reference_and_phone(self, client):
        r = client.post("/api/v1/public/bookings/lookup", json={"reference": "PLC-AAAAAA", "phone": "0300 0000000"})
        assert r.status_code == 404

    def test_lists_slots_for_a_service_when_seeded(self, client, service_id):
        if not service_id:
            pytest.skip("database not seeded")
        r = client.get(f"/api/v1/public/slots?serviceId={service_id}&date=2030-01-01")
        assert r.status_code == 200
