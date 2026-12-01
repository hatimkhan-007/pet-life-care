import { Prisma, type Appointment } from "@prisma/client";
import { prisma, type Tx } from "../db";
import { generateSlots, isSlotAvailable, type SlotInput } from "../domain/slots";
import { ACTIVE_STATUSES, canTransition } from "../domain/transitions";
import { renderTemplate } from "../domain/template";
import { conflict, notFound, badRequest, AppError } from "../utils/errors";
import { addDays, dayOfWeek, formatLocal, zonedToUtc } from "../utils/time";
import { generateReference } from "../utils/crypto";
import { getSettings } from "./settings";
import { notifyStaff, notifyCustomerEmail } from "./notify";

const SLOT_TAKEN = () => conflict("Sorry, that time was just taken. Please choose another slot.", "SLOT_TAKEN");

/** Builds the slot-engine input from DB state for one local date. */
export async function slotInputFor(serviceId: string, date: string, db: Tx | typeof prisma = prisma, excludeAppointmentId?: string): Promise<{ input: SlotInput; service: { id: string; durationMinutes: number; name: string } }> {
  const [settings, service] = await Promise.all([getSettings(), db.service.findFirst({ where: { id: serviceId, isActive: true, deletedAt: null } })]);
  if (!service) throw notFound("Service not available");
  const tz = settings.timezone;
  const dayStart = zonedToUtc(date, "00:00", tz), dayEnd = zonedToUtc(addDays(date, 1), "00:00", tz);
  const [hours, holiday, busy] = await Promise.all([
    db.openingHours.findUnique({ where: { dayOfWeek: dayOfWeek(date) } }),
    db.holiday.findUnique({ where: { date: new Date(date + "T00:00:00Z") } }),
    db.appointment.findMany({ where: { status: { in: [...ACTIVE_STATUSES] }, startsAt: { gte: dayStart, lt: dayEnd }, ...(excludeAppointmentId ? { id: { not: excludeAppointmentId } } : {}) }, select: { startsAt: true, endsAt: true } }),
  ]);
  return {
    service,
    input: {
      date, hours: hours ?? undefined, isHoliday: !!holiday, durationMinutes: service.durationMinutes, intervalMinutes: settings.slotIntervalMinutes,
      timezone: tz, now: new Date(), minNoticeMinutes: settings.minNoticeMinutes, maxAdvanceDays: settings.maxAdvanceDays, busy, dailyBookingLimit: settings.dailyBookingLimit,
    },
  };
}

export async function availableSlots(serviceId: string, date: string) {
  const { input } = await slotInputFor(serviceId, date);
  return generateSlots(input);
}

function isExclusionViolation(e: unknown) {
  const err = e as { code?: string; meta?: { code?: string; message?: string }; message?: string };
  return (err.code === "P2010" && /23P01/.test(JSON.stringify(err.meta ?? {}))) || /Appointment_no_overlap_excl|23P01|exclusion constraint/i.test(err.message ?? "");
}

export interface CreateBookingInput {
  customer: { fullName: string; phone: string; email?: string; address?: string };
  pet: { name: string; species: "DOG" | "CAT" | "BIRD" | "RABBIT" | "OTHER"; breed?: string; estimatedAgeMonths?: number };
  serviceId: string; startsAt: string; notes?: string;
}

/**
 * Creates a booking atomically. Three layers stop double-booking:
 * 1) slot re-validation inside the transaction, 2) pg_advisory_xact_lock serialising bookings,
 * 3) the database EXCLUDE constraint (final guarantee, mapped to SLOT_TAKEN).
 */
export async function createPublicBooking(input: CreateBookingInput) {
  const startsAt = new Date(input.startsAt);
  const settings = await getSettings();
  try {
    const appt = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(727001)`;
      const date = new Intl.DateTimeFormat("en-CA", { timeZone: settings.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(startsAt);
      const { input: si, service } = await slotInputFor(input.serviceId, date, tx);
      if (!isSlotAvailable(si, startsAt)) throw SLOT_TAKEN();
      const customer = await tx.customer.upsert({
        where: { phone: input.customer.phone },
        update: { fullName: input.customer.fullName, ...(input.customer.email ? { email: input.customer.email } : {}), ...(input.customer.address ? { address: input.customer.address } : {}) },
        create: { fullName: input.customer.fullName, phone: input.customer.phone, email: input.customer.email, address: input.customer.address },
      });
      // Re-use an existing pet with the same name for this customer (case-insensitive) instead of duplicating.
      let pet = await tx.pet.findFirst({ where: { customerId: customer.id, deletedAt: null, name: { equals: input.pet.name, mode: "insensitive" }, species: input.pet.species } });
      pet ??= await tx.pet.create({ data: { customerId: customer.id, name: input.pet.name, species: input.pet.species, breed: input.pet.breed, estimatedAgeMonths: input.pet.estimatedAgeMonths } });
      const status = settings.autoConfirm ? "CONFIRMED" : "PENDING";
      const a = await tx.appointment.create({
        data: { reference: generateReference(), customerId: customer.id, petId: pet.id, serviceId: service.id, startsAt, endsAt: new Date(startsAt.getTime() + service.durationMinutes * 60000), status, customerNotes: input.notes, confirmedAt: status === "CONFIRMED" ? new Date() : null },
        include: { service: true, pet: true, customer: true },
      });
      return a;
    }, { timeout: 10_000 });
    const when = formatLocal(appt.startsAt, settings.timezone);
    await notifyStaff("APPOINTMENT_RECEIVED", `New booking ${appt.reference}: ${appt.pet.name} (${appt.service.name}) on ${when.date} at ${when.time}`, appt.id);
    await notifyCustomerEmail(appt.customer.email, `Your Pet Life Care booking ${appt.reference}`, `Hello ${appt.customer.fullName},\n\nWe received your request for ${appt.pet.name} (${appt.service.name}) on ${when.date} at ${when.time}. Status: ${appt.status}.\nYour reference: ${appt.reference}\n\n${settings.clinicName}`, "APPOINTMENT_RECEIVED", appt.id);
    return appt;
  } catch (e) {
    if (e instanceof AppError) throw e;
    if (isExclusionViolation(e)) throw SLOT_TAKEN();
    throw e;
  }
}

/** Change an appointment's status following the allowed state machine. */
export async function setStatus(id: string, to: Appointment["status"]) {
  const a = await prisma.appointment.findUnique({ where: { id } });
  if (!a) throw notFound("Appointment not found");
  if (!canTransition(a.status, to)) throw badRequest(`Cannot change a ${a.status.toLowerCase()} appointment to ${to.toLowerCase()}`);
  const now = new Date();
  return prisma.appointment.update({
    where: { id },
    data: { status: to, confirmedAt: to === "CONFIRMED" ? now : a.confirmedAt, completedAt: to === "COMPLETED" ? now : a.completedAt, cancelledAt: ["CANCELLED", "REJECTED"].includes(to) ? now : a.cancelledAt, changeRequestType: null, changeRequestedAt: null, changeRequestedStartAt: null, changeRequestNote: null },
    include: { customer: true, pet: true, service: true },
  });
}

export async function reschedule(id: string, startsAtIso: string) {
  const a = await prisma.appointment.findUnique({ where: { id }, include: { service: true } });
  if (!a) throw notFound("Appointment not found");
  if (!(ACTIVE_STATUSES as readonly string[]).includes(a.status)) throw badRequest("Only pending or confirmed appointments can be rescheduled");
  const startsAt = new Date(startsAtIso);
  const settings = await getSettings();
  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(727001)`;
      const date = new Intl.DateTimeFormat("en-CA", { timeZone: settings.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(startsAt);
      const { input } = await slotInputFor(a.serviceId, date, tx, a.id);
      if (!isSlotAvailable(input, startsAt)) throw SLOT_TAKEN();
      return tx.appointment.update({ where: { id }, data: { startsAt, endsAt: new Date(startsAt.getTime() + a.service.durationMinutes * 60000), changeRequestType: null, changeRequestedAt: null, changeRequestedStartAt: null, changeRequestNote: null }, include: { customer: true, pet: true, service: true } });
    });
  } catch (e) { if (e instanceof AppError) throw e; if (isExclusionViolation(e)) throw SLOT_TAKEN(); throw e; }
}

export const bookingSummary = (a: { reference: string; status: string; startsAt: Date; endsAt: Date; service: { name: string }; pet: { name: string }; changeRequestType: string | null }, tz: string) => ({
  reference: a.reference, status: a.status, startsAt: a.startsAt.toISOString(), endsAt: a.endsAt.toISOString(),
  service: a.service.name, petName: a.pet.name, changeRequested: a.changeRequestType, display: formatLocal(a.startsAt, tz),
});

export async function renderWhatsAppMessage(templateKey: string, a: { reference: string; startsAt: Date; customer: { fullName: string }; pet: { name: string }; service: { name: string } }) {
  const [t, s] = await Promise.all([prisma.whatsAppTemplate.findUnique({ where: { key: templateKey } }), getSettings()]);
  if (!t || !t.isActive) return null;
  const when = formatLocal(a.startsAt, s.timezone);
  return renderTemplate(t.body, { customerName: a.customer.fullName, petName: a.pet.name, service: a.service.name, date: when.date, time: when.time, reference: a.reference, clinicName: s.clinicName });
}
export { Prisma };
