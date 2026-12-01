"""Database engine and session handling (SQLAlchemy 2.0, synchronous, psycopg 3)."""
from __future__ import annotations

from typing import Iterator, Optional

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import get_env

_engine: Optional[Engine] = None
_factory: Optional[sessionmaker[Session]] = None


class Base(DeclarativeBase):
    """Declarative base. Models live in app/models.py."""


def get_engine() -> Engine:
    global _engine, _factory
    if _engine is None:
        _engine = create_engine(get_env().sqlalchemy_url, pool_pre_ping=True, pool_size=10, max_overflow=10)
        _factory = sessionmaker(bind=_engine, expire_on_commit=False, autoflush=True)
    return _engine


def session_factory() -> sessionmaker[Session]:
    get_engine()
    assert _factory is not None
    return _factory


def new_session() -> Session:
    """A standalone session (scripts, audit writes, housekeeping)."""
    return session_factory()()


def get_db() -> Iterator[Session]:
    """FastAPI dependency: one session per request. Handlers call db.commit() themselves."""
    db = new_session()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def dispose_engine() -> None:
    global _engine, _factory
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _factory = None
