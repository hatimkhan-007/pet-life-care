# API Reference

Base path `/api/v1`. JSON in, JSON out. Errors: `{ "error": { "code", "message", "details?" } }` with 400/401/403/404/409/413/422/429/500.
**Status:** implemented in code (FastAPI); **not yet executed** (see IMPLEMENTATION_STATUS). pytest integration tests cover the main security behaviours. The URLs and payloads are identical to the former Express API. Interactive OpenAPI docs are available at `/api/docs` outside production. Validation failures return 422 with `details: [{ field, message }]`.

## Authentication model
Staff sign in with `POST /auth/login`; the server sets an `HttpOnly; SameSite=Strict` cookie `plc_session` (and `Secure` in production) plus a readable cookie `plc_csrf`. Every non-GET admin/auth request must send `X-CSRF-Token: <plc_csrf value>`. Tokens are never placed in localStorage.

## Public (no login)
| Method & path | Purpose |
|---|---|
| GET `/public/site` | Public clinic info, hours, holidays, location, vet profile, WhatsApp link (only if configured) |
| GET `/public/services` | Published services |
| GET `/public/slots?serviceId=&date=YYYY-MM-DD` | Free slots (ISO UTC) |
| POST `/public/bookings` | Create booking → `{reference,status,startsAt,...}`; 409 `SLOT_TAKEN` if raced |
| POST `/public/bookings/lookup` | `{reference, phone}` → booking summary (both must match) |
| POST `/public/bookings/change-request` | `{reference, phone, type:"CANCEL"|"RESCHEDULE", requestedStartsAt?, note?}` |
| GET `/public/blog`, `/public/blog/:slug` | Published articles |
| GET `/public/reviews` · POST `/public/reviews` | Approved reviews · submit (starts `PENDING`) |
| POST `/public/contact` | Contact message |

Example booking request:
```json
{ "customer": { "fullName": "Test Owner", "phone": "0300 0000000" },
  "pet": { "name": "Rex", "species": "DOG" },
  "serviceId": "<uuid>", "startsAt": "2026-12-10T09:00:00.000Z", "notes": "First visit" }
```
Response `201`: `{ "reference": "PLC-7K3M9Q", "status": "PENDING", "startsAt": "...", "service": "Consultations", "petName": "Rex", "display": { "date": "Thu, 10 Dec 2026", "time": "2:00 PM" } }`

Public forms include a hidden `website` honeypot field and are rate limited (20 submissions/hour/IP; lookups 15/15 min).

## Auth
`POST /auth/login` · `GET /auth/me` · `POST /auth/logout` · `POST /auth/change-password` · `POST /auth/forgot-password` (always same response) · `POST /auth/reset-password`.

## Admin (`/admin/*`, session + CSRF + permission)
| Path | Permission |
|---|---|
| GET `/admin/dashboard` | dashboard:read |
| GET/POST `/admin/appointments`, GET `/:id`, PATCH `/:id/status`, PATCH `/:id/reschedule`, POST `/:id/notes`, GET `/:id/whatsapp-link` | appointments:read / write (+ whatsapp:manage) |
| GET/POST/PUT/DELETE `/admin/customers[/:id]` | customers:read / write |
| GET/POST/PUT/DELETE `/admin/pets[/:id]` | pets:read / write (`careNotes` needs pets:notes) |
| GET/POST/PUT/DELETE `/admin/services[/:id]` | services:manage |
| GET/POST/PUT/DELETE `/admin/blog[/:id]`, GET/POST `/admin/blog/categories` | blog:manage |
| GET `/admin/reviews`, PATCH `/:id` | reviews:moderate |
| GET `/admin/messages`, PATCH `/:id` | messages:manage |
| GET/PUT `/admin/settings`, PUT `/settings/hours`, POST/DELETE `/settings/holidays`, PUT `/settings/whatsapp-templates/:key` | settings:manage (templates: whatsapp:manage) |
| GET/PUT `/admin/location`, GET `/admin/location/geocode?q=` | location:manage |
| GET/POST `/admin/media` (multipart `file`) | media:manage |
| GET/POST/PUT `/admin/users` | users:manage |
| GET `/admin/audit` | audit:read |
| GET `/admin/notifications` | dashboard:read |

`GET /health` returns `{status:"ok"}` when the database answers.
