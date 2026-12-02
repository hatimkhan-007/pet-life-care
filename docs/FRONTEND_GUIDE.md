# Frontend Guide

Location: `frontend/`. Vite + React 18 in plain JSX/JavaScript (no TypeScript, no type-check step), Tailwind CSS v4 (CSS-first tokens in `src/index.css`).

```
src/
  main.jsx            providers: ErrorBoundary, QueryClient, Router, Toast, Auth
  App.jsx             route table (pages lazy-loaded)
  layouts/            PublicLayout (header, footer, WhatsApp button), AdminLayout (sidebar)
  pages/public/       Home About Services Booking ManageBooking Blog BlogPost Reviews Contact NotFound
  pages/admin/        Login Dashboard Appointments Customers Pets Services BlogAdmin ReviewsAdmin Messages Location Settings Users Audit
  components/ui/      button form(Input/Select/Textarea/Field) card badge dialog(Radix) table toast
  components/common/  ClinicMap(Leaflet) VetIllustration Seo States ErrorBoundary ProtectedRoute WhatsAppButton BackgroundAnimation
  context/AuthContext session state (GET /auth/me); no tokens are stored client-side
  lib/                api.js (fetch wrapper), types.js (JSDoc typedefs of API shapes), format.js, utils.js
```

- **Design tokens**: deep forest green primary (`#274a3a`), cream/sage surfaces, clay accent used sparingly — taken from the original design.
- **UI kit**: hand-written shadcn-style primitives (class-variance-authority, Radix Dialog/Slot); `components.json` (set to `tsx: false`) is included so `npx shadcn add …` generates JSX. Path alias `@/` -> `src/` is configured in `vite.config.js` and `jsconfig.json`.
- **State**: server state with TanStack Query; local form state with React Hook Form (+ Zod on the booking form). Query keys are invalidated after mutations.
- **API client** (`lib/api.ts`): `credentials: "include"`; for non-GET requests it echoes the `plc_csrf` cookie in `X-CSRF-Token`. Errors become `ApiError` with `code`, `message` and field `details`.
- **Routing**: `/admin/*` is wrapped by `ProtectedRoute` (login + per-page permission). This is a UX guard; the API enforces permissions regardless.
- **SEO**: `Seo` sets title/description/canonical/robots per route. Admin pages are `noindex`; `public/robots.txt` disallows `/admin`. Note: it is a client-rendered SPA (no SSR), so crawlers that do not run JavaScript will see only the shell.
- **Accessibility**: skip link, labelled fields with `aria` error messages, `role="radiogroup"` slot picker, focus rings, reduced-motion support for the background animation.
- **Images**: the home hero uses `public/images/hero-dog-cat.jpg` (from the original design, no people). Dr. Khan is shown as a clearly labelled illustration until a real photo is uploaded in Admin → Settings.
