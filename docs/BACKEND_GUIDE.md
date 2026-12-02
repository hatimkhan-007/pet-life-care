# Backend Guide

Location: `backend/`. FastAPI + SQLAlchemy 2.0 (synchronous) + Alembic, PostgreSQL 16, Pydantic v2, Python 3.12.

```
app/
  config.py       validated environment (Env, load_env, get_env)
  permissions.py  roles <-> permissions default matrix
  db.py           engine, session factory, get_db dependency
  models.py       SQLAlchemy models (map the unchanged SQL schema; column names are the API field names)
  security.py     security headers, 100 kB body cap, Origin guard, rate limiters
  deps.py         server-side session, CSRF check, requires("perm") dependency
  validation.py   pydantic error -> 422 VALIDATION_ERROR, query-string parsing
  domain/         slots.py transitions.py template.py access.py     (pure, unit-tested)
  utils/          phone crypto time errors image_sniff serialize
  schemas/        pydantic request models: common booking auth admin
  services/       auth booking settings notify media audit
  integrations/   whatsapp email geocode
  routes/         public.py auth.py admin/{appointments,people,content,system}.py
  scripts/        seed.py create_admin.py
  main.py         create_app(): middleware, error handlers, uploads mount, routers
alembic/          env.py, versions/ (0001_init, 0002_booking_integrity), sql/ (the exact SQL they run)
tests/            unit/ integration/ db/
```

**Request flow:** `security headers -> CORS -> global rate limit (600 / 15 min) -> JSON size cap (100 kB) -> Origin guard -> route`. Admin routes add the `require_csrf` dependency (session -> authenticated -> CSRF) at router level, then `requires("permission")` per route, then pydantic validation of the body/query, handler, service, SQLAlchemy. Errors are converted by the handlers in `main.py` into `{ "error": { code, message, details? } }`; unexpected errors are logged and never leak internals.

**Conventions**
- All inputs are validated with Pydantic models in `app/schemas` (camelCase on the wire via aliases, snake_case in Python); phone numbers are normalised to digits-only international format (`923001234567`).
- The handlers are synchronous (`def`), so FastAPI runs them in a thread pool; each request gets one SQLAlchemy session (`get_db`) and commits explicitly.
- Writes to important entities call `audit()` (own transaction; secrets are scrubbed from metadata; it never raises into the request).
- Soft deletion (`deletedAt`) for customers, pets, services and blog posts keeps history.
- Optional integrations (`email`, `whatsapp`) are inert unless configured; skipped sends are recorded as `SKIPPED` notifications.
- Interactive API docs are served at `/api/docs` outside production.

**Commands** (run inside `backend/`): `uvicorn app.main:app --reload --port 4000` · `alembic upgrade head` · `python -m app.scripts.seed` · `python -m app.scripts.create_admin` · `pytest`.
