# Deployment Guide

## Before you deploy — clinic information
Fill in (Admin → Settings/Location): real phone, WhatsApp number, qualifications/biography, a real photo of Dr. Khan, social links, and a **verified map pin**. Generate strong secrets. Do **not** set `SEED_DEMO_DATA`.

## Docker Compose
```bash
cp .env.example .env     # set POSTGRES_PASSWORD, SESSION_SECRET, FRONTEND_URL/BACKEND_URL (your https domain), TRUST_PROXY=1
docker compose up -d --build
```
Services: `db` (PostgreSQL 16, no published port, volume `pgdata`), `backend` (Python image; runs `alembic upgrade head` then uvicorn on start; uploads volume), `frontend` (nginx on port 8080: SPA + proxy of `/api`, `/uploads`).
Create the first admin (migrations already ran): `docker compose exec -e ADMIN_EMAIL=you@clinic.com -e ADMIN_PASSWORD='…' backend python -m app.scripts.create_admin`, after running the seed once for roles and defaults (`docker compose exec backend python -m app.scripts.seed`). Alternatively run them from a checkout with `DATABASE_URL` pointing through an SSH tunnel; keep the database port closed to the internet.
*Note:* no lock files are committed yet: the frontend image falls back to `npm install` and the backend installs `backend/requirements.txt` (lower bounds only). Generate `frontend/package-lock.json` and pin Python versions (`pip freeze` or pip-tools) for reproducible builds.

## HTTPS
Put a TLS terminator in front of port 8080 (Caddy, nginx + certbot, or a cloud load balancer). Set `FRONTEND_URL` to the public `https://` origin; in production cookies are always `Secure`. Redirect HTTP→HTTPS and enable HSTS at the edge.

## PostgreSQL in production
Use a managed instance or a dedicated host; strong unique password; no public exposure; automated backups; the migration user must be able to `CREATE EXTENSION btree_gist` once (Alembic revision `0002_booking_integrity`).

## Backups
`pg_dump -Fc -U petlife petlife > backup-$(date +%F).dump` daily (cron) and copy off-site; back up the `uploads` volume too. **Test a restore** (`pg_restore`) before relying on it.

## Monitoring
`GET /api/v1/health` for uptime checks (503 if the database is unreachable); `docker compose logs -f backend`; consider an error tracker and disk/CPU alerts. The audit log (Admin → Audit) records staff actions.

## Updating
`git pull && docker compose up -d --build` (migrations apply automatically). Take a backup first.

## Hardening checklist
Rotate `SESSION_SECRET` if leaked (all sessions end); restrict the host firewall to 80/443/SSH; keep images updated; configure SMTP so password-reset links are e-mailed rather than logged; the rate limiter is in-memory per process, so use a shared store (and one uvicorn worker per limiter) if you run multiple API instances or workers.
