# Database Schema

PostgreSQL 16, UUID primary keys (`gen_random_uuid()`), `timestamptz` times. Source of truth: the SQL in `backend/alembic/sql/` (`0001_init.sql`, `0002_booking_integrity_and_audit_immutability.sql`), applied by the Alembic revisions in `backend/alembic/versions/`. The SQLAlchemy models in `backend/app/models.py` map these tables 1:1 (Python attributes are snake_case; the DB column names are the camelCase API field names).

```mermaid
erDiagram
  User ||--o{ UserRole : has
  Role ||--o{ UserRole : grants
  Role ||--o{ RolePermission : has
  Permission ||--o{ RolePermission : in
  User ||--o{ Session : owns
  User ||--o{ PasswordResetToken : requests
  Customer ||--o{ Pet : owns
  Customer ||--o{ Appointment : books
  Pet ||--o{ Appointment : attends
  Service ||--o{ Appointment : for
  Appointment ||--o{ AppointmentNote : has
  Appointment ||--o| Review : "verified by"
  User ||--o{ AuditLog : acts
  BlogCategory ||--o{ BlogPost : groups
  MediaAsset ||--o{ Pet : photo
  MediaAsset ||--o{ Service : image
  MediaAsset ||--o{ BlogPost : cover
```

## Models (24)
**Access:** `User`, `Role`, `Permission`, `RolePermission`, `UserRole`, `Session` (stores only the SHA-256 of the cookie token and of the CSRF token), `PasswordResetToken` (hashed, 30-minute expiry, single use).
**People:** `Customer` (unique normalised `phone`), `Pet` (private `careNotes`).
**Business:** `Service` (duration, optional price, `isActive` = bookable, `isPublished` = visible), `Appointment` (unique `reference`, status enum, optional customer change request), `AppointmentNote`.
**Configuration:** `ClinicSettings` and `ClinicLocation` (singleton rows enforced by a unique boolean), `OpeningHours` (one row per weekday), `Holiday`, `WhatsAppTemplate`.
**Content:** `BlogCategory`, `BlogPost`, `Review` (`isVerified`, `isSample`), `MediaAsset`, `ContactMessage`.
**Operations:** `Notification` (in-app, e-mail, WhatsApp delivery records), `AuditLog`.

Enums: AppointmentStatus, ChangeRequestType, PetSpecies, PetGender, RecordStatus, PublishStatus, ReviewStatus, MessageStatus, NotificationChannel, NotificationStatus.

## Constraints that are not part of the models (Alembic revision `0002_booking_integrity`)
- `Appointment_no_overlap_excl`: `EXCLUDE USING gist (tstzrange(startsAt, endsAt, '[)') WITH &&) WHERE status IN ('PENDING','CONFIRMED')` — two active appointments can never overlap. *Assumes one veterinarian/schedule; see "Future work".*
- CHECKs: `endsAt > startsAt`; rating 1–5; service duration 5–480 min and price ≥ 0; weekday 0–6; latitude/longitude ranges.
- `AuditLog` triggers raise an exception on UPDATE, DELETE and TRUNCATE (append-only).

## Indexes
Appointments by `startsAt`, `(status, startsAt)`, customer, pet, service; customers by name/e-mail/created; sessions by user/expiry; audit by time/entity/actor; reviews by `(status, createdAt)`; blog by `(status, publishedAt)`.

## Verification
Both migrations were applied to a real PostgreSQL 16 server and the constraints exercised with `backend/tests/db/constraints.sql` (see IMPLEMENTATION_STATUS). The SQL is the unchanged output of the former Prisma migrations. After the Python conversion it has not yet been re-applied through Alembic; run `alembic upgrade head` on a scratch database and then the constraint script to confirm. `app/models.py` was written by hand against that SQL, so check a few queries (or `alembic check`-style comparison) for drift.
