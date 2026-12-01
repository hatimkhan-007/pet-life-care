import { z } from "zod";
import { email } from "./common";

/** Policy: 12+ chars, upper, lower, digit; not trivially common. */
const COMMON = ["password1234", "123456789012", "qwertyuiop12", "administrator"];
export const strongPassword = z.string().min(12, "At least 12 characters").max(128)
  .refine((p) => /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p), "Use upper-case, lower-case and a number")
  .refine((p) => !COMMON.includes(p.toLowerCase()), "Too common");

export const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: strongPassword });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(20).max(200), newPassword: strongPassword });
