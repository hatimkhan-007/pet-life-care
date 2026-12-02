# Pet Life Care — Documentation

Pet Life Care is a web application for a veterinary clinic on Raiwind Road, Lahore (veterinarian: Dr. Umair Khan): a public website with online booking, and a staff dashboard to run the clinic.

> **Honest status:** the code is complete as specified, but only part of it has been executed (the TypeScript/Express/Prisma → JSX/FastAPI conversion was done offline). See [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for exactly what was verified and what you must run yourself.

## Features
- Public site: Home, About, Services, Booking (live free-slot picker), Manage booking, Blog, Reviews, Contact with map, floating WhatsApp button.
- Admin dashboard (`/admin`): appointments, customers, pets, services, blog, review moderation, messages, clinic location, settings (hours, holidays, booking rules, vet profile, WhatsApp templates), staff users, audit log.
- Database-enforced no-double-booking, role-based access, audit trail.
- Nothing is invented: phone number, qualifications, photo, social links and exact map pin are all **configured by the clinic** in Admin → Settings / Location.

## Stack
React (JSX) · Vite · Tailwind CSS v4 · shadcn/ui-style components · React Router · TanStack Query · React Hook Form · Zod · Recharts · Lucide · Leaflet/OpenStreetMap — Python · FastAPI · SQLAlchemy · Alembic · Pydantic · PostgreSQL — Vitest · React Testing Library · pytest · Playwright — Docker · Compose · nginx.

## Contents
| Document | Topic |
|---|---|
| [PROJECT_OVERVIEW](PROJECT_OVERVIEW.md) | Requirements, roles, workflows |
| [SYSTEM_ARCHITECTURE](SYSTEM_ARCHITECTURE.md) | Architecture and diagrams |
| [FRONTEND_GUIDE](FRONTEND_GUIDE.md) | React structure |
| [BACKEND_GUIDE](BACKEND_GUIDE.md) | FastAPI layers |
| [DATABASE_SCHEMA](DATABASE_SCHEMA.md) | Models, constraints, ER diagram |
| [API_REFERENCE](API_REFERENCE.md) | Endpoints |
| [AUTHENTICATION_AND_SECURITY](AUTHENTICATION_AND_SECURITY.md) | Auth, RBAC, CSRF, uploads, privacy |
| [APPOINTMENT_SYSTEM](APPOINTMENT_SYSTEM.md) | Slots and status workflow |
| [MAP_AND_LOCATION](MAP_AND_LOCATION.md) | Leaflet and geocoding |
| [WHATSAPP_INTEGRATION](WHATSAPP_INTEGRATION.md) | Click-to-Chat and optional API |
| [ADMIN_GUIDE](ADMIN_GUIDE.md) | Using the dashboard |
| [DEVELOPMENT_SETUP](DEVELOPMENT_SETUP.md) | Local setup |
| [TESTING_GUIDE](TESTING_GUIDE.md) | Tests |
| [DEPLOYMENT_GUIDE](DEPLOYMENT_GUIDE.md) | Docker, HTTPS, backups |
| [GIT_WORKFLOW](GIT_WORKFLOW.md) | Per-file commit scripts |
| [IMPLEMENTATION_STATUS](IMPLEMENTATION_STATUS.md) | What is done / verified |
