# Testing Guide

| Layer | Tool | Location | Command |
|---|---|---|---|
| Backend unit (pure logic, validators, env) | pytest | `backend/tests/unit` | `cd backend && pytest tests/unit` |
| Backend integration (HTTP, security) | pytest + FastAPI TestClient | `backend/tests/integration` | `cd backend && pytest tests/integration` (needs migrated + seeded DB) |
| Database constraints | psql | `backend/tests/db/constraints.sql` | `psql "$DATABASE_URL" -f backend/tests/db/constraints.sql` on a **scratch** database |
| Frontend unit/component | Vitest + React Testing Library | `frontend/src/**/*.test.js(x)` | `npm --prefix frontend test` |
| Browser end-to-end | Playwright | `e2e/public.spec.js` | `npx playwright install chromium` then `npm run e2e` (stack must be running) |

Set `DATABASE_URL` and `SESSION_SECRET` for integration tests; use a throwaway database — never production. Python tests need `pip install -r backend/requirements-dev.txt`. There is no type-check step: the frontend is plain JavaScript (JSDoc typedefs for API shapes are in `frontend/src/lib/types.js`).

## Results recorded so far
See [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md). After the conversion, only the unit tests of the pure Python modules were executed (offline sandbox without FastAPI/SQLAlchemy). The integration, Vitest/RTL and Playwright suites, and the SQL constraint script against the new Alembic migrations, have **not** been run since the conversion.

## Manual checklist before launch
Book a slot twice from two browsers (second must get "just taken"); confirm/cancel from admin; verify anonymous `/admin` redirects; try an `.exe` renamed `.jpg` upload (must be refused); check the mobile layout at 375 px; check no phone/e-mail of customers appears on public pages.
