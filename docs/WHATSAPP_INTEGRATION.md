# WhatsApp Integration

## 1. Click-to-Chat (works with no credentials)
Set the clinic's WhatsApp number in Admin → Settings (any format; stored as international digits such as `923001234567`). This enables:
- the floating WhatsApp button and "Chat on WhatsApp" buttons on the public site (`https://wa.me/<digits>?text=…`);
- in Admin → Appointments, a button that opens WhatsApp with a saved template filled in for that customer (staff press Send).
If no number is configured, the buttons are simply not shown.

## 2. Templates
Admin → Settings → WhatsApp templates. Seeded keys: `booking_confirmed`, `booking_cancelled`, `reminder`, `follow_up`. Placeholders: `{{customerName}} {{petName}} {{service}} {{date}} {{time}} {{reference}} {{clinicName}}`. Rendering is plain substitution (nothing is evaluated).

## 3. Optional automatic sending (WhatsApp Business Cloud API)
Only active when `WHATSAPP_ACCESS_TOKEN` **and** `WHATSAPP_PHONE_NUMBER_ID` are set on the server. Then confirmation/cancellation templates are also sent automatically and recorded in `Notification`. Without them nothing is sent and the Settings page shows "not configured". Meta restricts free-form business-initiated messages (approved message templates are required outside a 24-hour customer window); this implementation sends plain text messages and has **not been tested against the live API**.

Secrets live only in server environment variables, never in the frontend.
