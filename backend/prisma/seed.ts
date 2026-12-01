/**
 * Idempotent seed. Creates only structural data (roles, permissions, hours, default settings,
 * service list, message templates). NO testimonials, NO fake reviews, NO invented phone number.
 * Optional fictional demo customers are created only when SEED_DEMO_DATA=true and are clearly labelled.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PERMISSIONS, ROLE_NAMES, ROLE_PERMISSIONS } from "../src/config/permissions";
import { strongPassword } from "../src/validators/auth";

const prisma = new PrismaClient();

const SERVICES = [
  { name: "Consultations", slug: "consultations", description: "A check-up and discussion about your pet's health, behaviour or any concerns you have.", durationMinutes: 30 },
  { name: "Vaccinations", slug: "vaccinations", description: "Vaccination visits for dogs and cats. Ask the clinic which schedule suits your pet.", durationMinutes: 30 },
  { name: "Surgery", slug: "surgery", description: "Surgical consultations and procedures. Please book a consultation first so the vet can advise.", durationMinutes: 60 },
  { name: "Grooming", slug: "grooming", description: "Bathing and basic grooming care.", durationMinutes: 60 },
  { name: "Diagnostics", slug: "diagnostics", description: "Diagnostic consultations. The clinic will tell you which tests are available for your pet's situation.", durationMinutes: 30 },
  { name: "Home Visits", slug: "home-visits", description: "Home visit requests. Availability depends on your area; the clinic will confirm.", durationMinutes: 60 },
];
const TEMPLATES = [
  { key: "booking_confirmed", title: "Booking confirmed", body: "Hello {{customerName}}, your appointment for {{petName}} ({{service}}) on {{date}} at {{time}} is confirmed. Reference: {{reference}}. — {{clinicName}}" },
  { key: "booking_cancelled", title: "Booking cancelled", body: "Hello {{customerName}}, your appointment {{reference}} for {{petName}} on {{date}} at {{time}} has been cancelled. Please contact us to rebook. — {{clinicName}}" },
  { key: "reminder", title: "Appointment reminder", body: "Reminder: {{petName}} has an appointment ({{service}}) on {{date}} at {{time}}. Reference: {{reference}}. — {{clinicName}}" },
  { key: "follow_up", title: "Follow-up", body: "Hello {{customerName}}, we hope {{petName}} is doing well after the visit. Let us know if you have any questions. — {{clinicName}}" },
];

async function main() {
  for (const key of PERMISSIONS) await prisma.permission.upsert({ where: { key }, update: {}, create: { key } });
  for (const name of ROLE_NAMES) {
    const role = await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
    const perms = await prisma.permission.findMany({ where: { key: { in: [...ROLE_PERMISSIONS[name]] } } });
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({ data: perms.map((p) => ({ roleId: role.id, permissionId: p.id })) });
  }

  await prisma.clinicSettings.upsert({ where: { singleton: true }, update: {}, create: { singleton: true, email: "petlifecare23@gmail.com" } });
  // Approximate map centre only — admin must verify/adjust the pin. isVerified stays false.
  await prisma.clinicLocation.upsert({ where: { singleton: true }, update: {}, create: { singleton: true, latitude: 31.4004, longitude: 74.2146, isVerified: false } });
  for (let d = 0; d <= 6; d++) await prisma.openingHours.upsert({ where: { dayOfWeek: d }, update: {}, create: { dayOfWeek: d, opensAt: "14:00", closesAt: "22:00", isClosed: false } });
  for (const [i, s] of SERVICES.entries()) await prisma.service.upsert({ where: { slug: s.slug }, update: {}, create: { ...s, sortOrder: i } });
  for (const t of TEMPLATES) await prisma.whatsAppTemplate.upsert({ where: { key: t.key }, update: {}, create: t });
  for (const c of [{ name: "Pet Care Tips", slug: "pet-care-tips" }, { name: "Clinic News", slug: "clinic-news" }]) await prisma.blogCategory.upsert({ where: { slug: c.slug }, update: {}, create: c });

  const email = process.env.SEED_ADMIN_EMAIL, pw = process.env.SEED_ADMIN_PASSWORD;
  if (email && pw) {
    const ok = strongPassword.safeParse(pw);
    if (!ok.success) throw new Error("SEED_ADMIN_PASSWORD is too weak: " + ok.error.issues.map((i) => i.message).join(", "));
    if (!(await prisma.user.findUnique({ where: { email: email.toLowerCase() } }))) {
      const role = await prisma.role.findUniqueOrThrow({ where: { name: "SUPER_ADMIN" } });
      await prisma.user.create({ data: { email: email.toLowerCase(), fullName: "Clinic Administrator", passwordHash: await bcrypt.hash(pw, 12), roles: { create: [{ roleId: role.id }] } } });
      console.log(`Created super admin ${email}`);
    }
  } else console.log("No SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD set: no admin user created. Run `npm run create-admin`.");

  if (process.env.SEED_DEMO_DATA === "true") {
    for (let i = 1; i <= 3; i++) {
      const c = await prisma.customer.upsert({ where: { phone: `92300000000${i}` }, update: {}, create: { fullName: `FICTIONAL TEST OWNER ${i}`, phone: `92300000000${i}`, notes: "Fictional demo record. Delete before going live." } });
      if (!(await prisma.pet.findFirst({ where: { customerId: c.id } }))) await prisma.pet.create({ data: { customerId: c.id, name: `Test Pet ${i}`, species: i % 2 ? "DOG" : "CAT", careNotes: "Fictional demo data." } });
    }
    console.log("Fictional demo customers created (SEED_DEMO_DATA=true).");
  }
}
main().then(() => prisma.$disconnect()).catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
