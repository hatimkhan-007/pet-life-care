import { z } from "zod";
import { dateStr, email, hhmm, optText, phone, slug, text, uuid } from "./common";
import { PET_SPECIES } from "./booking";
import { ROLE_NAMES } from "../config/permissions";
import { strongPassword } from "./auth";

const nullableText = (max: number) => z.string().trim().max(max).nullable().optional();

export const serviceSchema = z.object({
  name: text(2, 100), slug: slug.optional(), description: text(10, 2000),
  price: z.coerce.number().min(0).max(10_000_000).nullable().optional(),
  durationMinutes: z.coerce.number().int().min(5).max(480).default(30),
  isActive: z.boolean().default(true), isPublished: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(10_000).default(0),
  imageAssetId: uuid.nullable().optional(),
});

export const customerSchema = z.object({ fullName: text(2, 100), phone, email: email.nullable().optional().or(z.literal("").transform(() => null)), address: nullableText(300), notes: nullableText(2000), status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE") });
export const petSchema = z.object({
  customerId: uuid, name: text(1, 60), species: z.enum(PET_SPECIES), breed: nullableText(80),
  dateOfBirth: dateStr.nullable().optional(), estimatedAgeMonths: z.coerce.number().int().min(0).max(600).nullable().optional(),
  gender: z.enum(["MALE", "FEMALE", "UNKNOWN"]).default("UNKNOWN"), careNotes: nullableText(5000), photoAssetId: uuid.nullable().optional(),
});

export const appointmentStatusSchema = z.object({ status: z.enum(["CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED", "NO_SHOW"]), note: optText(500) });
export const appointmentRescheduleSchema = z.object({ startsAt: z.string().datetime({ offset: true }) });
export const appointmentCreateSchema = z.object({ customerId: uuid, petId: uuid, serviceId: uuid, startsAt: z.string().datetime({ offset: true }), notes: optText(1000), autoConfirm: z.boolean().default(true) });
export const noteSchema = z.object({ body: text(1, 2000) });
export const appointmentListQuery = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "REJECTED", "NO_SHOW"]).optional(),
  from: dateStr.optional(), to: dateStr.optional(), q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const blogSchema = z.object({
  title: text(3, 160), slug: slug.optional(), excerpt: text(10, 400), content: text(20, 50_000),
  categoryId: uuid.nullable().optional(), status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  coverAssetId: uuid.nullable().optional(), seoTitle: nullableText(70), seoDescription: nullableText(170),
});
export const categorySchema = z.object({ name: text(2, 60), slug: slug.optional(), description: nullableText(300) });
export const reviewModerationSchema = z.object({ status: z.enum(["APPROVED", "REJECTED", "PENDING"]) });

export const settingsSchema = z.object({
  clinicName: text(2, 100), tagline: text(0, 200).optional(),
  email: email.nullable().optional().or(z.literal("").transform(() => null)),
  phone: z.string().trim().max(30).nullable().optional(),
  whatsappNumber: phone.nullable().optional().or(z.literal("").transform(() => null)),
  vetName: text(2, 100), vetTitle: nullableText(200), vetBio: nullableText(3000),
  vetPhotoAssetId: uuid.nullable().optional(), vetPhotoIsIllustration: z.boolean().optional(),
  logoAssetId: uuid.nullable().optional(),
  heroHeading: text(5, 160), heroSubtext: text(5, 400), aboutText: nullableText(5000),
  social: z.object({ facebook: z.string().url().optional().or(z.literal("")), instagram: z.string().url().optional().or(z.literal("")), youtube: z.string().url().optional().or(z.literal("")), linkedin: z.string().url().optional().or(z.literal("")) }).partial().optional(),
  timezone: z.string().refine((tz) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } }, "Unknown timezone"),
  currency: z.string().regex(/^[A-Z]{3}$/),
  slotIntervalMinutes: z.coerce.number().int().refine((n) => [10, 15, 20, 30, 45, 60].includes(n), "Choose 10, 15, 20, 30, 45 or 60"),
  autoConfirm: z.boolean(), dailyBookingLimit: z.coerce.number().int().min(1).max(500).nullable().optional(),
  minNoticeMinutes: z.coerce.number().int().min(0).max(60 * 24 * 14), maxAdvanceDays: z.coerce.number().int().min(1).max(365),
}).partial();

export const openingHoursSchema = z.array(z.object({
  dayOfWeek: z.number().int().min(0).max(6), opensAt: hhmm, closesAt: hhmm, isClosed: z.boolean(),
  breakStart: hhmm.nullable().optional(), breakEnd: hhmm.nullable().optional(),
}).refine((h) => h.isClosed || h.closesAt > h.opensAt, { message: "Closing time must be after opening time", path: ["closesAt"] })
  .refine((h) => (!h.breakStart && !h.breakEnd) || (!!h.breakStart && !!h.breakEnd && h.breakEnd > h.breakStart), { message: "Break needs a valid start and end", path: ["breakEnd"] })).length(7);
export const holidaySchema = z.object({ date: dateStr, reason: nullableText(200) });

export const locationSchema = z.object({
  label: text(2, 100), address: text(5, 300),
  latitude: z.coerce.number().min(-90).max(90), longitude: z.coerce.number().min(-180).max(180),
  zoom: z.coerce.number().int().min(3).max(19).default(15), isVerified: z.boolean().default(false),
});
export const geocodeQuery = z.object({ q: z.string().trim().min(3).max(200) });

export const whatsappTemplateSchema = z.object({ title: text(2, 100), body: text(5, 1000), isActive: z.boolean().default(true) });
export const userCreateSchema = z.object({ email, fullName: text(2, 100), phone: phone.optional(), password: strongPassword, roles: z.array(z.enum(ROLE_NAMES)).min(1) });
export const userUpdateSchema = z.object({ fullName: text(2, 100).optional(), isActive: z.boolean().optional(), roles: z.array(z.enum(ROLE_NAMES)).min(1).optional(), password: strongPassword.optional() });
export const auditQuery = z.object({ entityType: z.string().max(50).optional(), actorId: uuid.optional(), page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(50) });
