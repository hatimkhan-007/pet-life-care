import nodemailer from "nodemailer";
import { loadEnv } from "../config/env";

const env = () => loadEnv();
export const emailConfigured = () => { const e = env(); return !!(e.EMAIL_HOST && e.EMAIL_USER && e.EMAIL_PASSWORD); };

export async function sendEmail(to: string, subject: string, text: string): Promise<{ ok: boolean; error?: string }> {
  const e = env();
  if (!emailConfigured()) return { ok: false, error: "Email not configured" };
  try {
    const t = nodemailer.createTransport({ host: e.EMAIL_HOST, port: e.EMAIL_PORT ?? 587, secure: (e.EMAIL_PORT ?? 587) === 465, auth: { user: e.EMAIL_USER, pass: e.EMAIL_PASSWORD } });
    await t.sendMail({ from: e.EMAIL_FROM ?? e.EMAIL_USER, to, subject, text });
    return { ok: true };
  } catch (err) { return { ok: false, error: (err as Error).message.slice(0, 200) }; }
}
