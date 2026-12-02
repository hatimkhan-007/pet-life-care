"""Shared pytest setup. Unit tests are pure (no database); integration tests need PostgreSQL."""
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

# Safe defaults so modules that read the environment can be imported in unit tests.
os.environ.setdefault("SESSION_SECRET", "unit-test-session-secret-0123456789abcdef")
os.environ.setdefault("APP_ENV", "test")

import pytest  # noqa: E402


@pytest.fixture(autouse=True)
def _reset_rate_limiters():
    try:
        from app.security import ALL_LIMITERS
    except Exception:  # sqlalchemy/fastapi may be missing in a minimal environment
        yield
        return
    for limiter in ALL_LIMITERS:
        limiter.reset()
    yield
