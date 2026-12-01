# Testing Guide

| Layer | Tool | Location | Command |
|---|---|---|---|
| Backend unit (pure logic, validators, env) | Vitest | `backend/tests/unit` | `npm --prefix backend run test:unit` |
| Backend integration (HTTP, security) | Vitest + Supertest | `backend/tests/integration` | `npm --prefix backend run test:integration` (needs migrated + seeded DB) |
| Database constraints | psql | `backend/tests/db/constraints.sql` | `psql "$DATABASE_URL" -f backend/tests/db/constraints.sql` on a **scratch** database |
| Frontend unit/component | Vitest + React Testing Library | `frontend/src/**/*.test.ts(x)` | `npm --prefix frontend test` |
| Browser end-to-end | Playwright | `e2e/` | `npx playwright install chromium` then `npm run e2e` (stack must be running) |

Set `DATABASE_URL` and `SESSION_SECRET` for integration tests; use a throwaway database — never production.

## Results recorded so far
See [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md). In the authoring sandbox (no npm access) the 46 backend unit tests and 5 frontend format tests passed through a small `node:test` adapter, and the SQL constraint script was run against PostgreSQL 16. The Supertest, RTL and Playwright suites were written but **not executed**.

## Manual checklist before launch
Book a slot twice from two browsers (second must get "just taken"); confirm/cancel from admin; verify anonymous `/admin` redirects; try an `.exe` renamed `.jpg` upload (must be refused); check the mobile layout at 375 px; check no phone/e-mail of customers appears on public pages.
