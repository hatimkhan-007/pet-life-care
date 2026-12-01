export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const fmtTime12 = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`; };
export const fmtDateTime = (iso: string, tz = "Asia/Karachi") => new Intl.DateTimeFormat("en-GB", { timeZone: tz, dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
export const fmtDate = (iso: string, tz = "Asia/Karachi") => new Intl.DateTimeFormat("en-GB", { timeZone: tz, dateStyle: "medium" }).format(new Date(iso));
export const fmtTimeOnly = (iso: string, tz = "Asia/Karachi") => new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
export const fmtMoney = (n: number | null, cur = "PKR") => (n == null ? null : new Intl.NumberFormat("en-PK", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n));
export const todayLocal = (tz = "Asia/Karachi") => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
/** Group opening hours into display lines, e.g. "Mon–Sun: 2:00 PM – 10:00 PM". */
export function hoursSummary(h: { dayOfWeek: number; opensAt: string; closesAt: string; isClosed: boolean }[]): string[] {
  const order = [1, 2, 3, 4, 5, 6, 0]; const short = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const rows = order.map((d) => h.find((x) => x.dayOfWeek === d)).filter(Boolean) as typeof h;
  const label = (x: (typeof h)[number]) => (x.isClosed ? "Closed" : `${fmtTime12(x.opensAt)} – ${fmtTime12(x.closesAt)}`);
  const out: string[] = []; let i = 0;
  while (i < rows.length) { let j = i; while (j + 1 < rows.length && label(rows[j + 1]) === label(rows[i])) j++; out.push(`${i === j ? short[rows[i].dayOfWeek] : `${short[rows[i].dayOfWeek]}–${short[rows[j].dayOfWeek]}`}: ${label(rows[i])}`); i = j + 1; }
  return out;
}
