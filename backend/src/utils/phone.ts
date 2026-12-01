/**
 * Normalise a phone number to digits-only international format (WhatsApp wa.me style).
 * Pakistan-aware: "0321 1234567" → "923211234567". Returns null when it cannot be a valid number.
 */
export function normalizePhone(input: string, defaultCountryCode = "92"): string | null {
  if (typeof input !== "string") return null;
  let s = input.trim();
  if (!/^[+\d][\d\s\-().]*$/.test(s)) return null;
  const hadPlus = s.startsWith("+");
  let d = s.replace(/\D/g, "");
  if (!hadPlus && d.startsWith("00")) d = d.slice(2);
  else if (!hadPlus && d.startsWith("0")) d = defaultCountryCode + d.slice(1);
  if (d.length < 8 || d.length > 15) return null;
  if (d.startsWith("0")) return null;
  return d;
}

export function whatsappLink(phoneDigits: string, text?: string): string {
  const base = `https://wa.me/${phoneDigits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Mask all but the last 2 digits for logs and public confirmations. */
export function maskPhone(digits: string): string {
  return digits.length <= 4 ? "****" : `${"*".repeat(digits.length - 2)}${digits.slice(-2)}`;
}
