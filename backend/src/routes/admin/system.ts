import { Router } from "express";
import multer from "multer";
import { prisma } from "../../db";
import { ah } from "../../utils/asyncHandler";
import { validate, q } from "../../middleware/validate";
import { requirePermission } from "../../middleware/auth";
import { geocodeLimiter } from "../../middleware/security";
import { auditQuery, geocodeQuery, holidaySchema, locationSchema, openingHoursSchema, settingsSchema, userCreateSchema, userUpdateSchema, whatsappTemplateSchema } from "../../validators/admin";
import { audit } from "../../services/audit";
import { getLocation, getSettings } from "../../services/settings";
import { geocode } from "../../integrations/geocode";
import { whatsappApiConfigured } from "../../integrations/whatsapp";
import { emailConfigured } from "../../integrations/email";
import { saveImage, publicMediaUrl } from "../../services/media";
import { hashPassword } from "../../services/auth";
import { AppError, badRequest, conflict, notFound } from "../../utils/errors";
import { addDays, localDateString, zonedToUtc } from "../../utils/time";
import type { Env } from "../../config/env";

export function systemRouter(env: Env) {
  const r = Router();
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1, fields: 5 } });

  // Dashboard
  r.get("/dashboard", requirePermission("dashboard:read"), ah(async (_req, res) => {
    const s = await getSettings();
    const today = localDateString(new Date(), s.timezone);
    const t0 = zonedToUtc(today, "00:00", s.timezone), t1 = zonedToUtc(addDays(today, 1), "00:00", s.timezone);
    const d30 = zonedToUtc(addDays(today, -29), "00:00", s.timezone);
    const [todayCount, pending, changeRequests, customers, newMessages, recent, byStatus, upcoming] = await Promise.all([
      prisma.appointment.count({ where: { startsAt: { gte: t0, lt: t1 }, status: { in: ["PENDING", "CONFIRMED"] } } }),
      prisma.appointment.count({ where: { status: "PENDING" } }),
      prisma.appointment.count({ where: { changeRequestType: { not: null }, status: { in: ["PENDING", "CONFIRMED"] } } }),
      prisma.customer.count({ where: { deletedAt: null } }),
      prisma.contactMessage.count({ where: { status: "NEW" } }),
      prisma.appointment.findMany({ where: { startsAt: { gte: d30 } }, select: { startsAt: true, status: true, service: { select: { name: true } } } }),
      prisma.appointment.groupBy({ by: ["status"], _count: true }),
      prisma.appointment.findMany({ where: { startsAt: { gte: new Date() }, status: { in: ["PENDING", "CONFIRMED"] } }, orderBy: { startsAt: "asc" }, take: 8, include: { pet: { select: { name: true } }, service: { select: { name: true } }, customer: { select: { fullName: true } } } }),
    ]);
    const perDay: Record<string, number> = {}; const perService: Record<string, number> = {};
    for (let i = 29; i >= 0; i--) perDay[addDays(today, -i)] = 0;
    for (const a of recent) { const d = localDateString(a.startsAt, s.timezone); if (d in perDay) perDay[d]++; perService[a.service.name] = (perService[a.service.name] ?? 0) + 1; }
    res.json({ today: todayCount, pending, changeRequests, customers, newMessages,
      appointmentsPerDay: Object.entries(perDay).map(([date, count]) => ({ date, count })),
      byService: Object.entries(perService).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      byStatus: byStatus.map((x) => ({ status: x.status, count: x._count })),
      upcoming: upcoming.map((a) => ({ id: a.id, startsAt: a.startsAt, status: a.status, pet: a.pet.name, service: a.service.name, customer: a.customer.fullName })) });
  }));

  // Settings
  r.get("/settings", requirePermission("settings:manage"), ah(async (_req, res) => {
    const [settings, hours, holidays, templates] = await Promise.all([getSettings(), prisma.openingHours.findMany({ orderBy: { dayOfWeek: "asc" } }), prisma.holiday.findMany({ orderBy: { date: "asc" } }), prisma.whatsAppTemplate.findMany({ orderBy: { key: "asc" } })]);
    res.json({ settings, hours, holidays: holidays.map((h) => ({ ...h, date: h.date.toISOString().slice(0, 10) })), templates, integrations: { whatsappApi: whatsappApiConfigured(), email: emailConfigured() } });
  }));
  r.put("/settings", requirePermission("settings:manage"), validate(settingsSchema), ah(async (req, res) => {
    const s = await prisma.clinicSettings.update({ where: { singleton: true }, data: req.body });
    await audit(req, "settings.updated", "ClinicSettings", s.id, { fields: Object.keys(req.body) });
    res.json(s);
  }));
  r.put("/settings/hours", requirePermission("settings:manage"), validate(openingHoursSchema), ah(async (req, res) => {
    await prisma.$transaction((req.body as any[]).map((h) => prisma.openingHours.upsert({ where: { dayOfWeek: h.dayOfWeek }, update: { ...h, breakStart: h.breakStart ?? null, breakEnd: h.breakEnd ?? null }, create: { ...h, breakStart: h.breakStart ?? null, breakEnd: h.breakEnd ?? null } })));
    await audit(req, "settings.hours_updated", "OpeningHours", null);
    res.json(await prisma.openingHours.findMany({ orderBy: { dayOfWeek: "asc" } }));
  }));
  r.post("/settings/holidays", requirePermission("settings:manage"), validate(holidaySchema), ah(async (req, res) => {
    const date = new Date(req.body.date + "T00:00:00Z");
    if (await prisma.holiday.findUnique({ where: { date } })) throw conflict("That date is already a holiday");
    const h = await prisma.holiday.create({ data: { date, reason: req.body.reason ?? null } });
    await audit(req, "settings.holiday_added", "Holiday", h.id, { date: req.body.date });
    res.status(201).json({ ...h, date: req.body.date });
  }));
  r.delete("/settings/holidays/:id", requirePermission("settings:manage"), ah(async (req, res) => { await prisma.holiday.delete({ where: { id: String(req.params.id) } }); await audit(req, "settings.holiday_removed", "Holiday", String(req.params.id)); res.status(204).end(); }));
  r.put("/settings/whatsapp-templates/:key", requirePermission("whatsapp:manage"), validate(whatsappTemplateSchema), ah(async (req, res) => {
    const key = String(req.params.key).replace(/[^a-z_]/g, "");
    const t = await prisma.whatsAppTemplate.upsert({ where: { key }, update: req.body, create: { key, ...req.body } });
    await audit(req, "whatsapp.template_updated", "WhatsAppTemplate", t.id, { key });
    res.json(t);
  }));

  // Location
  r.get("/location", requirePermission("location:manage"), ah(async (_req, res) => { const l = await getLocation(); res.json({ ...l, latitude: Number(l.latitude), longitude: Number(l.longitude) }); }));
  r.put("/location", requirePermission("location:manage"), validate(locationSchema), ah(async (req, res) => {
    const l = await prisma.clinicLocation.update({ where: { singleton: true }, data: req.body });
    await audit(req, "location.updated", "ClinicLocation", l.id, { latitude: req.body.latitude, longitude: req.body.longitude, verified: req.body.isVerified });
    res.json({ ...l, latitude: Number(l.latitude), longitude: Number(l.longitude) });
  }));
  r.get("/location/geocode", requirePermission("location:manage"), geocodeLimiter, validate(geocodeQuery, "query"), ah(async (req, res) => {
    try { res.json(await geocode(q(req).q)); } catch { throw new AppError(502, "GEOCODER_UNAVAILABLE", "Address search is unavailable right now. You can drag the map marker instead."); }
  }));

  // Media
  r.get("/media", requirePermission("media:manage"), ah(async (_req, res) => { const m = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 100 }); res.json(m.map((a) => ({ ...a, url: publicMediaUrl(a.filename) }))); }));
  r.post("/media", requirePermission("media:manage"), upload.single("file"), ah(async (req, res) => {
    if (!req.file) throw badRequest("No file uploaded");
    const a = await saveImage(req.file, env.UPLOAD_DIR, env.MAX_UPLOAD_MB * 1024 * 1024, req.auth!.userId, typeof req.body?.altText === "string" ? req.body.altText : undefined);
    await audit(req, "media.uploaded", "MediaAsset", a.id, { name: a.originalName });
    res.status(201).json({ ...a, url: publicMediaUrl(a.filename) });
  }));

  // Users
  const userSel = { id: true, email: true, fullName: true, phone: true, isActive: true, lastLoginAt: true, createdAt: true, roles: { select: { role: { select: { name: true } } } } } as const;
  const shape = (u: any) => ({ ...u, roles: u.roles.map((x: any) => x.role.name) });
  r.get("/users", requirePermission("users:manage"), ah(async (_req, res) => res.json((await prisma.user.findMany({ where: { deletedAt: null }, select: userSel, orderBy: { createdAt: "asc" } })).map(shape))));
  r.post("/users", requirePermission("users:manage"), validate(userCreateSchema), ah(async (req, res) => {
    if (await prisma.user.findUnique({ where: { email: req.body.email } })) throw conflict("A user with this e-mail already exists");
    const roles = await prisma.role.findMany({ where: { name: { in: req.body.roles } } });
    const u = await prisma.user.create({ data: { email: req.body.email, fullName: req.body.fullName, phone: req.body.phone, passwordHash: await hashPassword(req.body.password), roles: { create: roles.map((x) => ({ roleId: x.id })) } }, select: userSel });
    await audit(req, "user.created", "User", u.id, { roles: req.body.roles });
    res.status(201).json(shape(u));
  }));
  r.put("/users/:id", requirePermission("users:manage"), validate(userUpdateSchema), ah(async (req, res) => {
    const id = String(req.params.id);
    if (id === req.auth!.userId && (req.body.isActive === false || (req.body.roles && !req.body.roles.includes("SUPER_ADMIN")))) throw badRequest("You cannot deactivate or demote your own account");
    if (!(await prisma.user.findFirst({ where: { id, deletedAt: null } }))) throw notFound("User not found");
    const { roles, password, ...rest } = req.body;
    const data: any = { ...rest };
    if (password) data.passwordHash = await hashPassword(password);
    if (roles) { const rs = await prisma.role.findMany({ where: { name: { in: roles } } }); data.roles = { deleteMany: {}, create: rs.map((x) => ({ roleId: x.id })) }; }
    const u = await prisma.user.update({ where: { id }, data, select: userSel });
    if (rest.isActive === false || password || roles) await prisma.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
    await audit(req, "user.updated", "User", id, { fields: Object.keys(req.body) });
    res.json(shape(u));
  }));

  // Audit log (read-only)
  r.get("/audit", requirePermission("audit:read"), validate(auditQuery, "query"), ah(async (req, res) => {
    const f = q(req); const where: any = { ...(f.entityType ? { entityType: f.entityType } : {}), ...(f.actorId ? { actorId: f.actorId } : {}) };
    const [total, items] = await Promise.all([prisma.auditLog.count({ where }), prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (f.page - 1) * f.pageSize, take: f.pageSize })]);
    res.json({ total, page: f.page, pageSize: f.pageSize, items });
  }));
  return r;
}
