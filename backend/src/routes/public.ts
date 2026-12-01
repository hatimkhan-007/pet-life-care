import { Router } from "express";
import { prisma } from "../db";
import { ah } from "../utils/asyncHandler";
import { validate, q } from "../middleware/validate";
import { lookupLimiter, publicWriteLimiter } from "../middleware/security";
import { changeRequestSchema, contactSchema, lookupSchema, publicBookingSchema, publicReviewSchema, slotsQuery } from "../validators/booking";
import * as booking from "../services/booking";
import { getHours, getLocation, getSettings } from "../services/settings";
import { notFound, badRequest } from "../utils/errors";
import { whatsappLink } from "../utils/phone";
import { publicMediaUrl } from "../services/media";
import { notifyStaff } from "../services/notify";
import { audit } from "../services/audit";

export const publicRouter = Router();

const mediaUrl = (a?: { filename: string } | null) => (a ? publicMediaUrl(a.filename) : null);

/** Only fields safe for the public. No customer data, no internal notes. */
publicRouter.get("/site", ah(async (_req, res) => {
  const [s, loc, hours, vetPhoto, logo] = await Promise.all([
    getSettings(), getLocation(), getHours(),
    prisma.mediaAsset.findFirst({ where: { id: (await getSettings()).vetPhotoAssetId ?? "00000000-0000-0000-0000-000000000000", isPublic: true } }),
    prisma.mediaAsset.findFirst({ where: { id: (await getSettings()).logoAssetId ?? "00000000-0000-0000-0000-000000000000", isPublic: true } }),
  ]);
  const holidays = await prisma.holiday.findMany({ where: { date: { gte: new Date() } }, orderBy: { date: "asc" }, take: 20, select: { date: true, reason: true } });
  res.json({
    clinicName: s.clinicName, tagline: s.tagline, email: s.email, phone: s.phone, currency: s.currency, timezone: s.timezone,
    whatsapp: s.whatsappNumber ? { number: s.whatsappNumber, link: whatsappLink(s.whatsappNumber, `Hello ${s.clinicName}, I would like some information.`) } : null,
    social: s.social, heroHeading: s.heroHeading, heroSubtext: s.heroSubtext, aboutText: s.aboutText,
    vet: { name: s.vetName, title: s.vetTitle, bio: s.vetBio, photoUrl: mediaUrl(vetPhoto), isIllustration: s.vetPhotoIsIllustration || !vetPhoto },
    logoUrl: mediaUrl(logo),
    location: { label: loc.label, address: loc.address, latitude: Number(loc.latitude), longitude: Number(loc.longitude), zoom: loc.zoom, isVerified: loc.isVerified },
    hours: hours.map((h) => ({ dayOfWeek: h.dayOfWeek, opensAt: h.opensAt, closesAt: h.closesAt, isClosed: h.isClosed })),
    holidays: holidays.map((h) => ({ date: h.date.toISOString().slice(0, 10), reason: h.reason })),
  });
}));

publicRouter.get("/services", ah(async (_req, res) => {
  const rows = await prisma.service.findMany({ where: { isPublished: true, deletedAt: null }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { image: true } });
  const s = await getSettings();
  res.json(rows.map((r) => ({ id: r.id, name: r.name, slug: r.slug, description: r.description, price: r.price ? Number(r.price) : null, currency: s.currency, durationMinutes: r.durationMinutes, bookable: r.isActive, imageUrl: mediaUrl(r.image) ?? r.imageUrl })));
}));

publicRouter.get("/slots", validate(slotsQuery, "query"), ah(async (req, res) => {
  const { serviceId, date } = q(req);
  res.json({ date, slots: await booking.availableSlots(serviceId, date) });
}));

publicRouter.post("/bookings", publicWriteLimiter, validate(publicBookingSchema), ah(async (req, res) => {
  const a = await booking.createPublicBooking(req.body);
  const s = await getSettings();
  await audit(null, "booking.created", "Appointment", a.id, { reference: a.reference, source: "WEBSITE" }, { email: "public" });
  res.status(201).json(booking.bookingSummary(a, s.timezone));
}));

/** Customer self-service lookup: needs BOTH the reference and the phone used at booking. */
async function findOwned(reference: string, phone: string) {
  const a = await prisma.appointment.findUnique({ where: { reference }, include: { customer: true, pet: true, service: true } });
  if (!a || a.customer.phone !== phone) throw notFound("No booking found with those details");
  return a;
}
publicRouter.post("/bookings/lookup", lookupLimiter, validate(lookupSchema), ah(async (req, res) => {
  const a = await findOwned(req.body.reference, req.body.phone);
  res.json(booking.bookingSummary(a, (await getSettings()).timezone));
}));
publicRouter.post("/bookings/change-request", lookupLimiter, validate(changeRequestSchema), ah(async (req, res) => {
  const a = await findOwned(req.body.reference, req.body.phone);
  if (!["PENDING", "CONFIRMED"].includes(a.status)) throw badRequest("This booking can no longer be changed");
  const updated = await prisma.appointment.update({ where: { id: a.id }, data: { changeRequestType: req.body.type, changeRequestedAt: new Date(), changeRequestedStartAt: req.body.requestedStartsAt ? new Date(req.body.requestedStartsAt) : null, changeRequestNote: req.body.note }, include: { service: true, pet: true } });
  await notifyStaff("CHANGE_REQUEST", `${req.body.type} requested for ${a.reference} by ${a.customer.fullName}`, a.id);
  res.json({ ...booking.bookingSummary(updated, (await getSettings()).timezone), message: "Your request was sent. The clinic will confirm shortly." });
}));

publicRouter.get("/blog", ah(async (req, res) => {
  const posts = await prisma.blogPost.findMany({ where: { status: "PUBLISHED", deletedAt: null, publishedAt: { lte: new Date() } }, orderBy: { publishedAt: "desc" }, take: 50, include: { category: true, cover: true } });
  res.json(posts.map((p) => ({ title: p.title, slug: p.slug, excerpt: p.excerpt, publishedAt: p.publishedAt, category: p.category?.name ?? null, coverUrl: mediaUrl(p.cover) ?? p.coverUrl })));
}));
publicRouter.get("/blog/:slug", ah(async (req, res) => {
  const p = await prisma.blogPost.findFirst({ where: { slug: String(req.params.slug), status: "PUBLISHED", deletedAt: null }, include: { category: true, cover: true } });
  if (!p) throw notFound("Article not found");
  res.json({ title: p.title, slug: p.slug, excerpt: p.excerpt, content: p.content, publishedAt: p.publishedAt, category: p.category?.name ?? null, coverUrl: mediaUrl(p.cover) ?? p.coverUrl, seoTitle: p.seoTitle, seoDescription: p.seoDescription });
}));

/** Only APPROVED reviews; never e-mail addresses. */
publicRouter.get("/reviews", ah(async (_req, res) => {
  const rows = await prisma.review.findMany({ where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 50 });
  const agg = await prisma.review.aggregate({ where: { status: "APPROVED", isSample: false }, _avg: { rating: true }, _count: true });
  res.json({ summary: { count: agg._count, average: agg._avg.rating ? Math.round(agg._avg.rating * 10) / 10 : null }, reviews: rows.map((r) => ({ id: r.id, authorName: r.authorName, rating: r.rating, body: r.body, verified: r.isVerified, createdAt: r.createdAt, isSample: r.isSample })) });
}));
publicRouter.post("/reviews", publicWriteLimiter, validate(publicReviewSchema), ah(async (req, res) => {
  const { reference, ...d } = req.body;
  let appointmentId: string | undefined; let isVerified = false;
  if (reference) {
    const a = await prisma.appointment.findUnique({ where: { reference }, include: { review: true } });
    if (a && a.status === "COMPLETED" && !a.review) { appointmentId = a.id; isVerified = true; }
  }
  await prisma.review.create({ data: { authorName: d.authorName, authorEmail: d.authorEmail, rating: d.rating, body: d.body, appointmentId, isVerified, status: "PENDING" } });
  res.status(201).json({ message: "Thank you! Your review will appear after the clinic approves it." });
}));

publicRouter.post("/contact", publicWriteLimiter, validate(contactSchema), ah(async (req, res) => {
  const { website: _hp, ...d } = req.body;
  const m = await prisma.contactMessage.create({ data: { ...d, ip: req.ip } });
  await notifyStaff("CONTACT_MESSAGE", `New message from ${m.name}`);
  res.status(201).json({ message: "Thanks, we received your message and will reply soon." });
}));
