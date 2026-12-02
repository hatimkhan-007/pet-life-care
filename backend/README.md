# Pet Life Care — backend

FastAPI + SQLAlchemy 2.0 + Alembic on PostgreSQL 16. Python 3.12+.

```bash
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env                                    # set DATABASE_URL and SESSION_SECRET, then export them
alembic upgrade head                                    # create tables + constraints
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='Strong-Passphrase-1' python -m app.scripts.seed
uvicorn app.main:app --reload --port 4000               # API docs: http://localhost:4000/api/docs
pytest                                                  # unit tests need no database
```

Layout: `app/config.py` (env), `app/models.py` (tables), `app/schemas/` (pydantic validation), `app/security.py`
(headers, rate limits, origin guard), `app/deps.py` (sessions, CSRF, permissions), `app/domain/` (pure rules),
`app/services/`, `app/routes/`, `app/scripts/` (seed, create_admin), `alembic/` (migrations), `tests/`.
Full guide: [../docs/BACKEND_GUIDE.md](../docs/BACKEND_GUIDE.md).
