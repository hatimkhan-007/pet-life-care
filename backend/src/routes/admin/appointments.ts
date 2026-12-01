import { Router } from "express";
import { prisma } from "../../db";
import { ah } from "../../utils/asyncHandler";
import { validate, q } from "../../middleware/validate";
import { can, requirePermission } from "../../middleware/auth";
import { appointmentCreateSchema, appointmentListQuery, appointmentRescheduleSchema, appointmentStatusSchema, noteSchema } from "../../validators/admin";
import * as booking from "../../services/booking";
import { audit } from "../../services/audit";
import { notFound } from "../../utils/errors";
import { zonedToUtc, addDays } from "../../utils/time";
import { getSettings } from "../../services/settings";
import { whatsappLink } from "../../utils/phone";
import { notifyCustomerWhatsApp, notifyCustomerEmail } from "../../services/notify";
import { generateReference } from "../../utils/crypto";

export const appointmentsRouter = Router();
const include = { customer: true, pet: { select: { id: true, name: true, species: true, breed: true } }, service: { select: { id: true, name: true, durationMinutes: true } }, notes: { orderBy: { createdAt: "desc" as const }, include: { author: { select: { fullName: true } } } } };

const redact = (req: any, a: any) => can(req, "customers:read") ? a : { ...a, customer: { id: a.customer.id, fullName: a.customer.fullName } };

appointmentsRouter.get("/", requirePermission("appointments:read"), validate(appointmentListQuery, "query"), ah(async (req, res) => {
  const f = q(req); const s = await getSettings();
  const where: any = {};
  if (f.status) where.status = f.status;
  if (f.from || f.to) where.startsAt = { ...(f.from ? { gte: zonedToUtc(f.from, "00:00", s.timezone) } : {}), ...(f.to ? { lt: zonedToUtc(addDays(f.to, 1), "00:00", s.timezone) } : {}) };
  if (f.q) where.OR = [{ reference: { contains: f.q.toUpperCase() } }, { customer: { fullName: { contains: f.q, mode: "insensitive" } } }, { pet: { name: { contains: f.q, mode: "insensitive" } } }];
  const [total, rows] = await Promise.all([prisma.appointment.count({ where }), prisma.appointment.findMany({ where, include, orderBy: { startsAt: "desc" }, skip: (f.page - 1) * f.pageSize, take: f.pageSize })]);
  res.json({ total, page: f.page, pageSize: f.pageSize, items: rows.map((a) => redact(req, a)) });
}));

appointmentsRouter.get("/:id", requirePermission("appointments:read"), ah(async (req, res) => {
  const a = await prisma.appointment.findUnique({ where: { id: String(req.params.id) }, include });
  if (!a) throw notFound("Appointment not found");
  res.json(redact(req, a));
}));

appointmentsRouter.post("/", requirePermission("appointments:write"), validate(appointmentCreateSchema), ah(async (req, res) => {
  const { customerId, petId, serviceId, startsAt, notes, autoConfirm } = req.body;
  const [c, p] = await Promise.all([prisma.customer.findFirst({ where: { id: customerId, deletedAt: null } }), prisma.pet.findFirst({ where: { id: petId, customerId, deletedAt: null } })]);
  if (!c || !p) throw notFound("Customer or pet not found");
  const created = await booking.createPublicBooking({ customer: { fullName: c.fullName, phone: c.phone }, pet: { name: p.name, species: p.species }, serviceId, startsAt, notes });
  const a = autoConfirm ? await booking.setStatus(created.id, "CONFIRMED") : created;
  await audit(req, "appointment.created", "Appointment", a.id, { reference: a.reference, source: "ADMIN" });
  res.status(201).json(a);
}));

appointmentsRouter.patch("/:id/status", requirePermission("appointments:write"), validate(appointmentStatusSchema), ah(async (req, res) => {
  const before = await prisma.appointment.findUnique({ where: { id: String(req.params.id) } });
  const a = await booking.setStatus(String(req.params.id), req.body.status);
  if (req.body.note) await prisma.appointmentNote.create({ data: { appointmentId: a.id, authorId: req.auth!.userId, body: req.body.note } });
  await audit(req, "appointment.status_changed", "Appointment", a.id, { from: before?.status, to: a.status });
  const s = await getSettings();
  if (["CONFIRMED", "CANCELLED", "REJECTED"].includes(a.status)) {
    const msg = await booking.renderWhatsAppMessage(a.status === "CONFIRMED" ? "booking_confirmed" : "booking_cancelled", a);
    if (msg) await notifyCustomerWhatsApp(a.customer.phone, msg, "APPOINTMENT_STATUS", a.id);
    await notifyCustomerEmail(a.customer.email, `Booking ${a.reference}: ${a.status.toLowerCase()}`, `Hello ${a.customer.fullName}, your booking ${a.reference} is now ${a.status.toLowerCase()}.\n${s.clinicName}`, "APPOINTMENT_STATUS", a.id);
  }
  res.json(redact(req, a));
}));

appointmentsRouter.patch("/:id/reschedule", requirePermission("appointments:write"), validate(appointmentRescheduleSchema), ah(async (req, res) => {
  const a = await booking.reschedule(String(req.params.id), req.body.startsAt);
  await audit(req, "appointment.rescheduled", "Appointment", a.id, { startsAt: a.startsAt });
  res.json(redact(req, a));
}));

appointmentsRouter.post("/:id/notes", requirePermission("appointments:write"), validate(noteSchema), ah(async (req, res) => {
  const n = await prisma.appointmentNote.create({ data: { appointmentId: String(req.params.id), authorId: req.auth!.userId, body: req.body.body } });
  await audit(req, "appointment.note_added", "Appointment", String(req.params.id));
  res.status(201).json(n);
}));

/** Click-to-Chat link with the saved template pre-filled; works with no API credentials. */
appointmentsRouter.get("/:id/whatsapp-link", requirePermission("appointments:read", "whatsapp:manage"), ah(async (req, res) => {
  const a = await prisma.appointment.findUnique({ where: { id: String(req.params.id) }, include: { customer: true, pet: true, service: true } });
  if (!a) throw notFound("Appointment not found");
  const key = String(req.query.template ?? "booking_confirmed").replace(/[^a-z_]/g, "");
  const text = (await booking.renderWhatsAppMessage(key, a)) ?? "";
  res.json({ link: whatsappLink(a.customer.phone, text || undefined), text });
}));
void generateReference;
