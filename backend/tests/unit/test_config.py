import pytest

from app.config import load_env

OK = {"DATABASE_URL": "postgresql://u:p@h/db", "SESSION_SECRET": "x" * 40}


def test_loads_defaults():
    e = load_env(OK)
    assert e.PORT == 4000 and e.is_prod is False and e.cookie_secure is False
    assert e.sqlalchemy_url == "postgresql+psycopg://u:p@h/db"
    assert e.cors_origins == ["http://localhost:5173"]


def test_fails_without_secrets():
    with pytest.raises(RuntimeError):
        load_env({})
    with pytest.raises(RuntimeError):
        load_env({**OK, "SESSION_SECRET": "short"})


def test_production_forces_secure_cookies_and_rejects_placeholder_secret():
    assert load_env({**OK, "APP_ENV": "production"}).cookie_secure is True
    with pytest.raises(RuntimeError):
        load_env({**OK, "APP_ENV": "production", "SESSION_SECRET": "change-me-" * 5})


def test_empty_optional_values_are_treated_as_unset():
    e = load_env({**OK, "EMAIL_PORT": "", "EMAIL_HOST": ""})
    assert e.EMAIL_PORT is None and e.EMAIL_HOST is None


def test_extra_cors_origins_are_normalised():
    e = load_env({**OK, "CORS_ORIGINS": "https://a.example/, https://b.example"})
    assert e.cors_origins == ["http://localhost:5173", "https://a.example", "https://b.example"]
