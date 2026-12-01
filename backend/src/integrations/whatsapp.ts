import { loadEnv } from "../config/env";

/** True only when the real WhatsApp Business Cloud API credentials are present. Click-to-Chat never needs them. */
export const whatsappApiConfigured = () => { const e = loadEnv(); return !!(e.WHATSAPP_ACCESS_TOKEN && e.WHATSAPP_PHONE_NUMBER_ID); };

export async function sendWhatsApp(toDigits: string, body: string): Promise<{ ok: boolean; error?: string }> {
  const e = loadEnv();
  if (!whatsappApiConfigured()) return { ok: false, error: "WhatsApp Business API not configured" };
  try {
    const r = await fetch(`https://graph.facebook.com/v20.0/${encodeURIComponent(e.WHATSAPP_PHONE_NUMBER_ID!)}/messages`, {
      method: "POST", headers: { Authorization: `Bearer ${e.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: toDigits, type: "text", text: { body } }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) return { ok: false, error: `WhatsApp API responded ${r.status}` };
    return { ok: true };
  } catch (err) { return { ok: false, error: (err as Error).message.slice(0, 200) }; }
}
