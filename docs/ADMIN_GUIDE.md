# Admin Guide

Sign in at `/admin/login`. Menu items appear according to your role.

1. **First-time set-up (do this before going live)** — Settings: phone, WhatsApp number, e-mail, social links, Dr. Khan's qualifications/biography and a **real photo** (until then a labelled illustration is shown); opening hours and holidays; booking rules. Location: place the pin exactly and tick *Verified*. Services: edit descriptions so they only state what the clinic really offers.
2. **Dashboard** — today's appointments, pending, change requests, customers, new messages, 30-day chart, popular services, upcoming list.
3. **Appointments** — filter/search; *Manage* to confirm, reject, cancel, complete, mark no-show, reschedule, add internal notes, open WhatsApp with a template. Destructive status changes ask for confirmation.
4. **Customers / Pets** — search, add, edit, archive (history kept). Clinical `careNotes` are visible only with the `pets:notes` permission.
5. **Services** — publish/hide, make bookable or not, price (optional), duration, order.
6. **Blog** — drafts and published articles, categories, SEO fields. Publish only facts you can stand behind; articles are general information, not medical advice.
7. **Reviews** — approve or reject; only approved ones appear publicly. Never approve invented reviews.
8. **Messages** — contact-form inbox.
9. **Users** (super admin) — create staff, change roles, disable.
10. **Audit log** — read-only history of important actions.
Change your own password via the API endpoint `/auth/change-password` (a UI form for this is **not** implemented yet; see IMPLEMENTATION_STATUS).
