import { addDays, dayOfWeek, localDateString, zonedToUtc } from "../utils/time";

export interface DayHours { opensAt: string; closesAt: string; isClosed: boolean; breakStart?: string | null; breakEnd?: string | null }
export interface Interval { startsAt: Date; endsAt: Date }
export interface SlotInput {
  date: string;                      // clinic-local YYYY-MM-DD
  hours: DayHours | undefined;       // hours for that weekday
  isHoliday: boolean;
  durationMinutes: number;
  intervalMinutes: number;
  timezone: string;
  now: Date;
  minNoticeMinutes: number;
  maxAdvanceDays: number;
  busy: Interval[];                  // active (PENDING/CONFIRMED) appointments
  dailyBookingLimit?: number | null;
}
export interface Slot { startsAt: string; endsAt: string }

const hm = (s: string) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
export const overlaps = (a: Interval, b: Interval) => a.startsAt < b.endsAt && b.startsAt < a.endsAt;

/** Bookable slots for one local date. Pure function: no I/O. */
export function generateSlots(i: SlotInput): Slot[] {
  if (!i.hours || i.hours.isClosed || i.isHoliday) return [];
  if (i.durationMinutes <= 0 || i.intervalMinutes <= 0) return [];
  const today = localDateString(i.now, i.timezone);
  if (i.date < today || i.date > addDays(today, i.maxAdvanceDays)) return [];
  if (i.dailyBookingLimit != null) {
    const count = i.busy.filter((b) => localDateString(b.startsAt, i.timezone) === i.date).length;
    if (count >= i.dailyBookingLimit) return [];
  }
  const open = hm(i.hours.opensAt), close = hm(i.hours.closesAt);
  if (close <= open) return [];
  const bs = i.hours.breakStart ? hm(i.hours.breakStart) : null;
  const be = i.hours.breakEnd ? hm(i.hours.breakEnd) : null;
  const earliest = i.now.getTime() + i.minNoticeMinutes * 60000;
  const out: Slot[] = [];
  for (let t = open; t + i.durationMinutes <= close; t += i.intervalMinutes) {
    const end = t + i.durationMinutes;
    if (bs != null && be != null && t < be && bs < end) continue;
    const pad = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
    const startsAt = zonedToUtc(i.date, pad(t), i.timezone);
    const endsAt = new Date(startsAt.getTime() + i.durationMinutes * 60000);
    if (startsAt.getTime() < earliest) continue;
    if (i.busy.some((b) => overlaps({ startsAt, endsAt }, b))) continue;
    out.push({ startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() });
  }
  return out;
}

/** True when the exact interval is one of the offered slots (guards against forged times). */
export function isSlotAvailable(i: SlotInput, startsAt: Date): boolean {
  return generateSlots(i).some((s) => s.startsAt === startsAt.toISOString());
}

export { dayOfWeek };
