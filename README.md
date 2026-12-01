# Pet Life Care

Web application for **Pet Life Care**, a veterinary clinic on Raiwind Road, Lahore (Dr. Umair Khan): public website with online booking plus a staff dashboard.

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui-style components, React Router, TanStack Query, React Hook Form, Zod, Recharts, Lucide, Leaflet/OpenStreetMap
- **Backend:** Node.js, Express, TypeScript, Prisma, PostgreSQL, Zod
- **Quality:** Vitest, React Testing Library, Supertest, Playwright · **Ops:** Docker, Compose, nginx

> ⚠️ **Read [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) first.** The project was written in an offline sandbox. The database migrations, the booking/availability/RBAC/validation logic and the commit script were executed and tested there; the Express/Prisma runtime, the Vite build, Docker images and browser tests were **not** run and must be verified on your machine (`npm install`, `npm run typecheck`, `npm test`).

## Quick start
```bash
cp backend/.env.example backend/.env        # set DATABASE_URL and SESSION_SECRET
npm run install:all
cd backend && npx prisma migrate dev && SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='Strong-Passphrase-1' npm run seed && cd ..
npm run dev:backend      # :4000
npm run dev:frontend     # :5173  → /admin/login for staff
```
Docker: `cp .env.example .env && docker compose up -d --build` (site on :8080). Details: [docs/DEVELOPMENT_SETUP.md](docs/DEVELOPMENT_SETUP.md), [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md).

## Nothing is invented
No phone number, qualifications, photo, testimonials, ratings or exact map coordinates are hard-coded as fact. The clinic enters them in **Admin → Settings / Location**; until then the site shows nothing (or a clearly labelled illustration/approximate pin). Seed data contains no reviews and no real people.

## Documentation
All guides are in [docs/](docs/README.md). Per-file commit helper: `bash scripts/commit-each-file.sh --dry-run` ([docs/GIT_WORKFLOW.md](docs/GIT_WORKFLOW.md)).
