import { z } from "zod";
import { normalizePhone } from "../utils/phone";
import { isValidDateString } from "../utils/time";

const noCtl = (s: string) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(s);
export const text = (min: number, max: number) =>
  z.string().trim().min(min).max(max).refine(noCtl, "Contains invalid characters");
export const optText = (max: number) =>
  z.string().trim().max(max).refine(noCtl, "Contains invalid characters").optional().or(z.literal("").transform(() => undefined));
export const uuid = z.string().uuid();
export const phone = z.string().trim().transform((v, ctx) => {
  const n = normalizePhone(v);
  if (!n) { ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a valid phone number, e.g. 0300 1234567 or +92 300 1234567" }); return z.NEVER; }
  return n;
});
export const email = z.string().trim().toLowerCase().email().max(254);
export const dateStr = z.string().refine(isValidDateString, "Use YYYY-MM-DD");
export const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");
export const pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and hyphens only").max(120);
