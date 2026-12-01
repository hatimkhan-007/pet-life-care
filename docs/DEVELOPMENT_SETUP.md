# Development Setup

Requirements: Node.js 20+ (22 recommended), npm, PostgreSQL 16 (or Docker), Git.

## 1. PostgreSQL
**Docker (any OS):** `docker run --name plc-db -e POSTGRES_USER=petlife -e POSTGRES_PASSWORD=devpassword -e POSTGRES_DB=petlife -p 5432:5432 -d postgres:16-alpine`
**Linux:** `sudo apt install postgresql` then `sudo -u postgres createuser -P petlife && sudo -u postgres createdb -O petlife petlife`
**macOS:** `brew install postgresql@16 && brew services start postgresql@16 && createuser -P petlife && createdb -O petlife petlife`
**Windows:** install PostgreSQL 16 from postgresql.org (or use Docker Desktop / WSL2), create user `petlife` and database `petlife` with pgAdmin or `psql`.
The `btree_gist` extension (bundled with PostgreSQL contrib) is created by the migration; the DB user needs permission to create extensions (use a superuser for the first migration or pre-create it: `CREATE EXTENSION btree_gist;`).

## 2. Configuration
```bash
cp .env.example .env            # root, for docker compose
cp backend/.env.example backend/.env
# edit backend/.env: DATABASE_URL, SESSION_SECRET (openssl rand -base64 48)
```
Never commit `.env`.

## 3. Install, migrate, seed
```bash
npm run install:all
cd backend
npx prisma generate
npx prisma migrate dev          # applies prisma/migrations
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='Choose-A-Strong-Passphrase1' npm run seed
```
(Windows PowerShell: set the two variables with `$env:SEED_ADMIN_EMAIL="..."` first.) Add `SEED_DEMO_DATA=true` only for local demos (adds clearly-labelled fictional customers).
Verify there is no schema drift: `npx prisma migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma --shadow-database-url <url>` should report no changes.

## 4. Run
```bash
npm run dev:backend    # http://localhost:4000  (health: /api/v1/health)
npm run dev:frontend   # http://localhost:5173  (proxies /api and /uploads)
```
Public site at `/`, staff login at `/admin/login`.
