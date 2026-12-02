# System Architecture

```mermaid
flowchart LR
  B[Browser<br/>React SPA] -- HTTPS --> N[nginx<br/>static files + reverse proxy]
  N -- /api, /uploads --> A[FastAPI<br/>Python + uvicorn]
  A -- SQLAlchemy --> D[(PostgreSQL 16)]
  A -- optional --> W[WhatsApp Cloud API]
  A -- optional --> M[SMTP]
  A -- geocode proxy --> G[OpenStreetMap Nominatim]
  B -- tiles --> T[OpenStreetMap tile server]
```

- **Single origin in production**: nginx serves the SPA and proxies `/api` and `/uploads`, so cookies are first-party (`SameSite=Strict`) and no CORS is needed. In development Vite proxies `/api` to port 4000.
- **Backend layers**: routes → dependencies/middleware (validation, auth, CSRF, permissions) → services (business rules) → SQLAlchemy. Pure rules (slot generation, status transitions, RBAC matrix, phone/time helpers) live in `app/domain` and `app/utils` with no I/O so they can be unit-tested.
- **Secrets** exist only in server environment variables. The frontend receives only public values; geocoding and WhatsApp calls are made by the server.

## Booking sequence
```mermaid
sequenceDiagram
  participant V as Visitor
  participant API
  participant DB
  V->>API: GET /public/slots?serviceId&date
  API->>DB: hours, holidays, active appointments
  API-->>V: free slots
  V->>API: POST /public/bookings
  API->>DB: BEGIN; advisory lock; re-check slot; upsert customer/pet; INSERT appointment
  DB-->>API: OK or exclusion violation
  API-->>V: 201 + reference (or 409 SLOT_TAKEN)
```
