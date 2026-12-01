# Deployment Guide

## Before you deploy — clinic information
Fill in (Admin → Settings/Location): real phone, WhatsApp number, qualifications/biography, a real photo of Dr. Khan, social links, and a **verified map pin**. Generate strong secrets. Do **not** set `SEED_DEMO_DATA`.

## Docker Compose
```bash
cp .env.example .env     # set POSTGRES_PASSWORD, SESSION_SECRET, FRONTEND_URL/BACKEND_URL (your https domain), TRUST_PROXY=1
docker compose up -d --build
```
Services: `db` (PostgreSQL 16, no published port, volume `pgdata`), `backend` (runs `prisma migrate deploy` on start; uploads volume), `frontend` (nginx on port 8080: SPA + proxy of `/api`, `/uploads`).
Create the first admin (migrations already ran): run the seed from a machine with Node and `DATABASE_URL` pointing at the database, or open a shell in a dev checkout connected through an SSH tunnel; keep the database port closed to the internet. The runtime image intentionally omits dev tooling (`tsx`).
*Note:* no `package-lock.json` is committed yet; Dockerfiles fall back to `npm install`. Generate lockfiles (`npm install` in each folder) and commit them for reproducible builds.

## HTTPS
Put a TLS terminator in front of port 8080 (Caddy, nginx + certbot, or a cloud load balancer). Set `FRONTEND_URL` to the public `https://` origin; in production cookies are always `Secure`. Redirect HTTP→HTTPS and enable HSTS at the edge.

## PostgreSQL in production
Use a managed instance or a dedicated host; strong unique password; no public exposure; automated backups; the migration user must be able to `CREATE EXTENSION btree_gist` once.

## Backups
`pg_dump -Fc -U petlife petlife > backup-$(date +%F).dump` daily (cron) and copy off-site; back up the `uploads` volume too. **Test a restore** (`pg_restore`) before relying on it.

## Monitoring
`GET /api/v1/health` for uptime checks (503 if the database is unreachable); `docker compose logs -f backend`; consider an error tracker and disk/CPU alerts. The audit log (Admin → Audit) records staff actions.

## Updating
`git pull && docker compose up -d --build` (migrations apply automatically). Take a backup first.

## Hardening checklist
Rotate `SESSION_SECRET` if leaked (all sessions end); restrict the host firewall to 80/443/SSH; keep images updated; configure SMTP so password-reset links are e-mailed rather than logged; run behind a shared rate-limit store if you run multiple API instances.
