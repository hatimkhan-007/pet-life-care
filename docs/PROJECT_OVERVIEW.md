# Project Overview

## Business requirements
A small veterinary clinic needs (1) a trustworthy public website, (2) online appointment requests that cannot clash, and (3) a private tool for staff to manage customers, pets and bookings.

**Clinic facts used by default** (all editable in the admin): name Pet Life Care; veterinarian Dr. Umair Khan; Raiwind Road near Riphah International University, Lahore; e-mail petlifecare23@gmail.com (seeded as the initial public e-mail); open Monday–Sunday 2:00 PM–10:00 PM (seeded opening hours).
**Deliberately left blank until the clinic supplies them:** phone number (the original design only had `0321 16585xx`, with the last two digits unknown), qualifications, biography, a real photo of Dr. Khan, social links, and a verified map pin.

## Users and roles
| Role | Typical use | Notable permissions |
|---|---|---|
| SUPER_ADMIN | Owner | Everything, including staff users |
| ADMIN | Manager | Everything except managing users |
| RECEPTIONIST | Front desk | Appointments, customers, pets (no clinical notes), messages, WhatsApp |
| VETERINARIAN | Clinical | Appointments, customers (read), pets incl. clinical notes |
| Public visitor | Pet owner | Browse, book, look up own booking, submit reviews/messages |

The permission matrix lives in `backend/src/config/permissions.ts` and is seeded into the database.

## Workflows
1. **Booking** — visitor picks service → date → free slot → enters details → receives a reference like `PLC-7K3M9Q`. Status starts `PENDING` (or `CONFIRMED` if auto-confirm is on). Staff are notified in-app.
2. **Staff handling** — staff confirm/reject/cancel/complete/no-show; they can add notes and send a WhatsApp message via Click-to-Chat.
3. **Customer changes** — with reference + phone the customer can request cancellation; staff action it.
4. **Reviews** — submitted as `PENDING`; only approved reviews are public. A review that quotes the reference of a *completed* appointment is labelled "Verified visit".
5. **Content** — services, blog, hours, holidays and clinic details are managed in the admin; no mock data is the permanent source.
