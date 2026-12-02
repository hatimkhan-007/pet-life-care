# Implementation Status

_Updated at the end of the build session. "Verified" means it was actually executed; everything else is written but unproven._

## Conversion note (TypeScript/Express/Prisma → JSX/FastAPI)
The frontend was converted from `.tsx`/`.ts` to `.jsx`/`.js` and the backend rewritten from Express + Prisma + Zod to FastAPI + SQLAlchemy + Alembic + pydantic. The conversion was done in a sandbox **without network access**: FastAPI, SQLAlchemy, Alembic, psycopg and bcrypt could not be installed, so the API itself has never been started.

## Verified (executed during the conversion)
| Item | Evidence |
|---|---|
| Slot engine, status transitions, RBAC matrix, phone/time/crypto/template/image-sniff helpers | 55 pytest unit tests passed (`cd backend && pytest tests/unit`) |
| Pydantic request validators and environment validation | same test run |
| Every backend module compiles; no undefined names; every intra-package import resolves | `py_compile` + a static AST check |
| Every frontend `.jsx`/`.js` file parses as valid JSX | TypeScript parser syntax check (55 files, 0 errors) |
| Baseline + additive SQL (unchanged from the Prisma era): overlap exclusion, append-only audit log, CHECK/UNIQUE constraints | `backend/tests/db/constraints.sql`, run against PostgreSQL 16 during the original build |
| `scripts/commit-each-file.sh` | scratch-repo tests during the original build |

## Written but NOT executed (run these first)
1. `cd backend && pip install -r requirements-dev.txt`
2. `alembic upgrade head` (applies the same SQL as the old Prisma migrations), then `python -m app.scripts.seed`
3. `pytest` (the integration tests in `tests/integration` run once `DATABASE_URL` and `SESSION_SECRET` point at a migrated PostgreSQL)
4. `uvicorn app.main:app --reload --port 4000` and open `/api/docs`
5. `cd frontend && npm install && npm test && npm run build` (the frontend tests, Vite/Tailwind build and Playwright e2e tests have not been run since the conversion)
6. `docker compose up --build` (no Docker daemon was available)

Known conversion risks to check: SQLAlchemy model/column mapping against the SQL schema (`app/models.py`), JSON shapes of the admin routes against the frontend, and WhatsApp/SMTP/Nominatim integrations (no network).

## Implemented features
Public: home, about, services, booking with live slots, manage/cancel-request, blog, reviews (approved only, verified badge), contact + map, floating WhatsApp button. Admin: login/forgot/reset, dashboard with charts, appointments (status, reschedule, notes, WhatsApp link), customers, pets, services, blog, review moderation, messages, location editor (drag/search), settings (clinic, vet profile + photo upload, hours, holidays, booking rules, WhatsApp templates), users/roles, audit log. Backend: sessions + CSRF + RBAC, rate limits, secure uploads, audit log, notifications records.

## Known gaps / not implemented
- No UI form for changing your own password (API exists); no notification panel in the UI (records exist, `GET /admin/notifications`).
- No UI upload for service images, blog covers, pet photos or logo (backend supports them via `/admin/media`; only the vet photo is wired).
- Customers can request cancellation only; reschedule requests exist in the API but not in the UI.
- Single schedule: the overlap constraint assumes one veterinarian.
- No two-factor auth; password-reset link falls back to the server log without SMTP.
- SPA is client-rendered (limited SEO for non-JS crawlers); no sitemap generated.
- No `package-lock.json` file (generate with `npm install`).
- The default map pin is approximate and unverified by design.

## Content policy decisions
Removed from the original HTML: invented testimonials, the "4.8 / 250+" rating, unsupported equipment claims, and both photos of a woman. Phone number is blank until supplied (original had `0321 16585xx`). Dr. Umair Khan appears only as a labelled illustration until a real photo is uploaded.

## Future work
Multi-vet scheduling, reminders via approved WhatsApp templates, patient medical records, online payments, sitemap/SSR, 2FA.
