# Authentication and Security

## Authentication
- Passwords: **bcrypt (cost 12)** via the `bcrypt` package (`app/services/auth.py`; input is truncated to bcrypt's 72-byte limit). Policy: ≥12 characters with upper-case, lower-case and a digit; trivially common values rejected.
- Sessions are server-side rows. The cookie holds a random 256-bit token; only its SHA-256 is stored. Sessions expire after `SESSION_TTL_HOURS` (default 12) and are revoked on logout, password change/reset and user disable/role change.
- Brute force: login rate limit (10 / 15 min / IP) **and** per-account lockout (5 failures → 15 minutes). Unknown e-mails take the same time as wrong passwords; the error message is identical.
- Password reset: single-use hashed token, 30 minutes. If SMTP is not configured the link is written to the **server log** for the operator — treat logs as sensitive and configure SMTP in production.

## Cookies & CSRF
`plc_session`: HttpOnly, SameSite=Strict, Secure in production. CSRF: a second random token is stored hashed on the session; mutating requests must echo it in `X-CSRF-Token` (checked in constant time). An `Origin` allow-list check applies to **all** non-GET requests, including public forms. Nothing is stored in localStorage.

## RBAC
Enforced only on the backend (`requires("permission")` dependency in `app/deps.py`). 18 permissions × 4 roles (`backend/app/permissions.py`). Examples: receptionists cannot read pets' clinical notes (`pets:notes`) — the field is stripped from responses and ignored on update; only SUPER_ADMIN manages users; users cannot demote or disable themselves.

## HTTP hardening
Security-header middleware in `app/security.py` (CSP `default-src 'none'` for API responses, HSTS in production, `no-referrer`, `nosniff`), CORS allow-list with credentials, 100 KB JSON limit, global rate limit (600 / 15 min), stricter limits on public writes, lookups, geocoding and password reset. nginx adds its own CSP for the SPA (tiles from `tile.openstreetmap.org` only).

## Uploads
Admin only. Extension allow-list (jpg/jpeg/png/webp), size limit (`MAX_UPLOAD_MB`), declared MIME must equal the type detected from **magic bytes**; SVG is refused. Files are stored under a generated UUID name inside `UPLOAD_DIR` (path traversal impossible), served as static files with `nosniff`, never executed.

## Privacy
Public endpoints expose no customer data, phone numbers, addresses, internal notes or reviewer e-mails. Booking lookup needs the reference **and** the phone. Customers can only request changes; staff decide. A `mask_phone` helper exists for log output. Seed data contains no real people.

## Audit log
Logins (success/failure/lockout), password events, bookings, status changes, edits to customers/pets/services/blog/settings/location/users, uploads and moderation are recorded with actor, IP and user agent. Database triggers make the table append-only.

## Validation & injection
Every route validates with Pydantic models (`app/schemas`); SQLAlchemy parameterises queries (no string-built SQL; the raw statements are constant or bound parameters). React escapes output; blog Markdown is rendered into React elements, never `dangerouslySetInnerHTML`.

## Known limitations
No 2FA; reset link logging fallback; in-memory rate-limit store (per process — use a shared store if you scale to several API instances); SPA is not server-rendered. A real penetration test has **not** been performed.
