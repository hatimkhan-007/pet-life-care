# Backend Guide

Location: `backend/`. Express 4 + TypeScript (CommonJS), Prisma 6, PostgreSQL, Zod.

```
src/
  config/       env.ts (validated env), permissions.ts (roles ↔ permissions)
  domain/       slots.ts transitions.ts template.ts access.ts   (pure, unit-tested)
  utils/        phone crypto time errors imageSniff asyncHandler
  validators/   Zod schemas: common booking auth admin
  middleware/   security(helmet, CORS, rate limits, origin guard) auth(session, CSRF, permissions) validate errors
  services/     auth booking settings notify media audit
  integrations/ whatsapp email geocode
  routes/       public.ts auth.ts admin/{appointments,people,content,system}.ts
  app.ts server.ts
prisma/         schema.prisma migrations/ seed.ts
tests/          unit/ integration/ db/
```

**Request flow:** `helmet/cors → rate limit → JSON (100 kb) → cookies → origin guard → route`. Admin routes add `loadSession → requireAuth → requireCsrf → requirePermission(...)` → `validate(zod)` → handler → service → Prisma. Errors are converted by `errorHandler` into `{ "error": { code, message, details? } }`; unexpected errors never leak internals.

**Conventions**
- All inputs are validated with Zod; phone numbers are normalised to digits-only international format (`923001234567`).
- Writes to important entities call `audit()` (secrets are scrubbed from metadata).
- Soft deletion (`deletedAt`) for customers, pets, services and blog posts keeps history.
- Optional integrations (`email`, `whatsapp`) are inert unless configured; skipped sends are recorded as `SKIPPED` notifications.

**Scripts:** `npm run dev | build | start | typecheck | test | seed | create-admin | prisma:migrate | prisma:deploy`.
