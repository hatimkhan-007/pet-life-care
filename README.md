# Pet Life Care

Web application for **Pet Life Care**, a veterinary clinic on Raiwind Road, Lahore (Dr. Umair Khan): public website with online booking plus a staff dashboard.

- **Frontend:** React (plain JSX / JavaScript), Vite, Tailwind CSS, shadcn/ui-style components, React Router, TanStack Query, React Hook Form, Zod, Recharts, Lucide, Leaflet/OpenStreetMap
- **Backend:** Python 3.12, FastAPI, SQLAlchemy 2.0, Alembic, Pydantic, PostgreSQL
- **Quality:** Vitest, React Testing Library, pytest, Playwright · **Ops:** Docker, Compose, nginx

> ⚠️ **Read [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) first.** The project was converted from TypeScript/Express/Prisma to JSX and FastAPI/SQLAlchemy in an offline sandbox. The pure-logic Python modules (slots, time, phone, transitions, validators) were executed there; the FastAPI/SQLAlchemy runtime, the Alembic migrations, the Vite build, Docker images and browser tests were **not** run and must be verified on your machine (`pip install -r backend/requirements-dev.txt`, `alembic upgrade head`, `pytest`, `npm test`).

## Quick start
```bash
cp backend/.env.example backend/.env        # set DATABASE_URL and SESSION_SECRET, then export them in your shell
python -m venv backend/.venv && source backend/.venv/bin/activate
npm run install:backend && npm run install:frontend
cd backend && alembic upgrade head && SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='Strong-Passphrase-1' python -m app.scripts.seed && cd ..
npm run dev:backend      # :4000  (API docs at /api/docs)
npm run dev:frontend     # :5173  → /admin/login for staff
```
Docker: `cp .env.example .env && docker compose up -d --build` (site on :8080). Details: [docs/DEVELOPMENT_SETUP.md](docs/DEVELOPMENT_SETUP.md), [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md).

## Nothing is invented
No phone number, qualifications, photo, testimonials, ratings or exact map coordinates are hard-coded as fact. The clinic enters them in **Admin → Settings / Location**; until then the site shows nothing (or a clearly labelled illustration/approximate pin). Seed data contains no reviews and no real people.

## Documentation
All guides are in [docs/](docs/README.md). Per-file commit helpers: `bash scripts/commit-each-file.sh --dry-run`, and `scripts/commit-all-files.sh` (explicit `git add` / `git commit` / `git push` per file) — see [docs/GIT_WORKFLOW.md](docs/GIT_WORKFLOW.md).
