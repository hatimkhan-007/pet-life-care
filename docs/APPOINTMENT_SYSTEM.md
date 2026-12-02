# Appointment System

## Availability (`backend/app/domain/slots.py`, unit-tested; orchestration in `app/services/booking.py`)
Slots for a date are generated from that weekday's opening hours at `slotIntervalMinutes` steps; a slot is offered only if it fits before closing, avoids the break, is not on a holiday, is at least `minNoticeMinutes` away, within `maxAdvanceDays`, does not overlap any PENDING/CONFIRMED appointment, and the `dailyBookingLimit` has not been reached. All wall-clock times use the clinic time zone (default `Asia/Karachi`) via `Intl`.

## Preventing double bookings (three layers)
1. The server re-validates that the requested start is an offered slot (forged times are rejected).
2. A transaction takes `pg_advisory_xact_lock` so concurrent bookings are serialised.
3. The database exclusion constraint is the final guarantee; its violation is mapped to `409 SLOT_TAKEN`.
Cancelled/rejected/completed/no-show appointments free their slot.

## Status workflow
```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> CONFIRMED
  PENDING --> REJECTED
  PENDING --> CANCELLED
  CONFIRMED --> COMPLETED
  CONFIRMED --> CANCELLED
  CONFIRMED --> NO_SHOW
```
Other moves are rejected (400). With *auto-confirm* on, bookings start as CONFIRMED.

## Customers and pets
A booking upserts the customer by normalised phone and re-uses a same-name pet of that customer. Staff can also create appointments for existing customers/pets and reschedule (re-checked against free slots, excluding the appointment itself).

## Customer self-service
Reference + phone → view status; request cancellation (note optional). The request is flagged on the dashboard for staff; the appointment is not changed automatically.

## Notifications
In-app notification records are created for staff on each booking/request/message (readable via `GET /admin/notifications`; there is no notification panel in the UI yet). E-mail to the customer if SMTP is configured. WhatsApp: Click-to-Chat links (always) or API sending (only if Business API credentials are set). Missing configuration is recorded as `SKIPPED`, never faked.
