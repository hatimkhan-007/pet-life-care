import { z } from "zod";
import { dateStr, email, optText, phone, text, uuid } from "./common";

export const PET_SPECIES = ["DOG", "CAT", "BIRD", "RABBIT", "OTHER"] as const;

export const slotsQuery = z.object({ serviceId: uuid, date: dateStr });

export const publicBookingSchema = z.object({
  customer: z.object({ fullName: text(2, 100), phone, email: email.optional().or(z.literal("").transform(() => undefined)), address: optText(300) }),
  pet: z.object({ name: text(1, 60), species: z.enum(PET_SPECIES), breed: optText(80), estimatedAgeMonths: z.coerce.number().int().min(0).max(600).optional() }),
  serviceId: uuid,
  startsAt: z.string().datetime({ offset: true }),
  notes: optText(1000),
  /** Honeypot: real users leave this empty. */
  website: z.string().max(0).optional(),
});

export const lookupSchema = z.object({ reference: z.string().trim().toUpperCase(), phone });
export const changeRequestSchema = lookupSchema.extend({
  type: z.enum(["CANCEL", "RESCHEDULE"]),
  requestedStartsAt: z.string().datetime({ offset: true }).optional(),
  note: optText(500),
}).refine((v) => v.type !== "RESCHEDULE" || !!v.requestedStartsAt, { message: "Choose a new time", path: ["requestedStartsAt"] });

export const contactSchema = z.object({
  name: text(2, 100), email, phone: phone.optional().or(z.literal("").transform(() => undefined)),
  subject: optText(150), message: text(10, 3000), website: z.string().max(0).optional(),
});

export const publicReviewSchema = z.object({
  authorName: text(2, 80), authorEmail: email.optional().or(z.literal("").transform(() => undefined)),
  rating: z.coerce.number().int().min(1).max(5), body: text(10, 1500),
  reference: z.string().trim().toUpperCase().optional().or(z.literal("").transform(() => undefined)),
  website: z.string().max(0).optional(),
});
