# Implementation Status

_Updated at the end of the build session. "Verified" means it was actually executed; everything else is written but unproven._

## Verified (executed in the sandbox)
| Item | Evidence |
|---|---|
| Baseline + additive SQL migrations apply on PostgreSQL 16 (24 tables) | psql run |
| No-overlap exclusion constraint: overlap rejected, adjacent allowed, cancelled slot reusable | `backend/tests/db/constraints.sql` |
| Audit log append-only (UPDATE/DELETE/TRUNCATE blocked) | same script |
| CHECK/UNIQUE constraints (time order, rating, duplicate phone) | same script |
| Slot engine, status transitions, RBAC matrix, phone/time/crypto/template helpers | 46 unit tests passed (Vitest files run through a `node:test` adapter) |
| Zod validators and environment validation | same 46 tests |
| Frontend `format.ts` (hours grouping, 12-hour time) | 5 tests passed |
| Frontend source compiles and all imports resolve | esbuild bundle of `main.tsx` (npm packages external) succeeded |
| `scripts/commit-each-file.sh` | scratch-repo tests: `--dry-run`, refusal without TTY, real run (sleep stubbed: 120, then random values 80 and 141), spaces in paths, `.env`/keys/`node_modules` skipped, "nothing to commit" exit |

## Written but NOT executed (verify on your machine)
- Express app, middleware, services and every Prisma query (no Express/Prisma available offline). A `tsc` pass against *stub* declarations found no errors in the authored code, but stubs hide type errors — run the real `npm run typecheck`.
- Supertest integration tests, React Testing Library test, Playwright e2e tests.
- Vite/Tailwind build and the look of the pages (no browser rendering was done; layout and colours are unreviewed).
- Docker images and `docker compose` (no Docker daemon in the sandbox).
- Hand-written migrations vs. Prisma schema drift (`prisma migrate diff`).
- WhatsApp Business API and SMTP sending; Nominatim geocoding (no network).

## Implemented features
Public: home, about, services, booking with live slots, manage/cancel-request, blog, reviews (approved only, verified badge), contact + map, floating WhatsApp button. Admin: login/forgot/reset, dashboard with charts, appointments (status, reschedule, notes, WhatsApp link), customers, pets, services, blog, review moderation, messages, location editor (drag/search), settings (clinic, vet profile + photo upload, hours, holidays, booking rules, WhatsApp templates), users/roles, audit log. Backend: sessions + CSRF + RBAC, rate limits, secure uploads, audit log, notifications records.

## Known gaps / not implemented
- No UI form for changing your own password (API exists); no notification panel in the UI (records exist, `GET /admin/notifications`).
- No UI upload for service images, blog covers, pet photos or logo (backend supports them via `/admin/media`; only the vet photo is wired).
- Customers can request cancellation only; reschedule requests exist in the API but not in the UI.
- Single schedule: the overlap constraint assumes one veterinarian.
- No two-factor auth; password-reset link falls back to the server log without SMTP.
- SPA is client-rendered (limited SEO for non-JS crawlers); no sitemap generated.
- No `package-lock.json` files (generate with `npm install`).
- The default map pin is approximate and unverified by design.

## Content policy decisions
Removed from the original HTML: invented testimonials, the "4.8 / 250+" rating, unsupported equipment claims, and both photos of a woman. Phone number is blank until supplied (original had `0321 16585xx`). Dr. Umair Khan appears only as a labelled illustration until a real photo is uploaded.

## Future work
Multi-vet scheduling, reminders via approved WhatsApp templates, patient medical records, online payments, sitemap/SSR, 2FA.
