import { prisma } from "../db";
import { sendEmail, emailConfigured } from "../integrations/email";
import { sendWhatsApp, whatsappApiConfigured } from "../integrations/whatsapp";

/** Records an in-app notification and, only when credentials exist, attempts e-mail / WhatsApp API delivery. */
export async function notifyStaff(type: string, body: string, appointmentId?: string) {
  await prisma.notification.create({ data: { channel: "IN_APP", type, body, status: "SENT", appointmentId, sentAt: new Date() } });
}

export async function notifyCustomerEmail(to: string | null | undefined, subject: string, body: string, type: string, appointmentId?: string) {
  if (!to) return;
  if (!emailConfigured()) { await prisma.notification.create({ data: { channel: "EMAIL", type, recipient: to, subject, body, status: "SKIPPED", error: "Email not configured", appointmentId } }); return; }
  const r = await sendEmail(to, subject, body);
  await prisma.notification.create({ data: { channel: "EMAIL", type, recipient: to, subject, body, status: r.ok ? "SENT" : "FAILED", error: r.error, appointmentId, sentAt: r.ok ? new Date() : null } });
}

export async function notifyCustomerWhatsApp(phoneDigits: string, body: string, type: string, appointmentId?: string) {
  if (!whatsappApiConfigured()) return { sent: false as const, reason: "WhatsApp Business API not configured" };
  const r = await sendWhatsApp(phoneDigits, body);
  await prisma.notification.create({ data: { channel: "WHATSAPP", type, recipient: phoneDigits, body, status: r.ok ? "SENT" : "FAILED", error: r.error, appointmentId, sentAt: r.ok ? new Date() : null } });
  return { sent: r.ok, reason: r.error };
}
