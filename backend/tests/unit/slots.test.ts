import { describe, it, expect } from "vitest";
import { generateSlots, isSlotAvailable, type SlotInput } from "../../src/domain/slots";
import { zonedToUtc } from "../../src/utils/time";

const tz = "Asia/Karachi";
const base = (over: Partial<SlotInput> = {}): SlotInput => ({
  date: "2026-12-10",
  hours: { opensAt: "14:00", closesAt: "22:00", isClosed: false },
  isHoliday: false, durationMinutes: 30, intervalMinutes: 30, timezone: tz,
  now: new Date("2026-12-01T00:00:00Z"), minNoticeMinutes: 60, maxAdvanceDays: 60, busy: [], ...over,
});

describe("generateSlots", () => {
  it("creates 16 half-hour slots for 14:00-22:00", () => {
    const s = generateSlots(base());
    expect(s.length).toBe(16);
    expect(s[0].startsAt).toBe("2026-12-10T09:00:00.000Z");
    expect(s[15].endsAt).toBe("2026-12-10T17:00:00.000Z");
  });
  it("returns nothing on closed day or holiday", () => {
    expect(generateSlots(base({ hours: { opensAt: "14:00", closesAt: "22:00", isClosed: true } }))).toEqual([]);
    expect(generateSlots(base({ isHoliday: true }))).toEqual([]);
  });
  it("skips slots that overlap an existing booking", () => {
    const busy = [{ startsAt: zonedToUtc("2026-12-10", "14:30", tz), endsAt: zonedToUtc("2026-12-10", "15:00", tz) }];
    const s = generateSlots(base({ busy }));
    expect(s.length).toBe(15);
    expect(s.some((x) => x.startsAt === "2026-12-10T09:30:00.000Z")).toBe(false);
  });
  it("longer services block more slots", () => {
    const busy = [{ startsAt: zonedToUtc("2026-12-10", "15:00", tz), endsAt: zonedToUtc("2026-12-10", "15:30", tz) }];
    const s = generateSlots(base({ durationMinutes: 60, busy }));
    const starts = s.map((x) => x.startsAt);
    expect(starts).not.toContain("2026-12-10T09:30:00.000Z"); // 14:30-15:30 overlaps
    expect(starts).not.toContain("2026-12-10T10:00:00.000Z"); // 15:00-16:00 overlaps
    expect(starts).toContain("2026-12-10T10:30:00.000Z");
  });
  it("last slot must end by closing time", () => {
    const s = generateSlots(base({ durationMinutes: 60 }));
    expect(s[s.length - 1].endsAt).toBe("2026-12-10T17:00:00.000Z");
  });
  it("honours break window", () => {
    const s = generateSlots(base({ hours: { opensAt: "14:00", closesAt: "22:00", isClosed: false, breakStart: "18:00", breakEnd: "19:00" } }));
    expect(s.length).toBe(14);
  });
  it("enforces minimum notice", () => {
    const now = new Date("2026-12-10T08:30:00Z"); // 13:30 local
    const s = generateSlots(base({ now, minNoticeMinutes: 60 }));
    expect(s[0].startsAt).toBe("2026-12-10T09:30:00.000Z"); // 14:30 local
  });
  it("rejects past dates and dates beyond the advance window", () => {
    expect(generateSlots(base({ date: "2026-11-30" }))).toEqual([]);
    expect(generateSlots(base({ date: "2027-03-01" }))).toEqual([]);
  });
  it("respects the daily booking limit", () => {
    const busy = [0, 1].map((i) => ({ startsAt: zonedToUtc("2026-12-10", `1${4 + i}:00`, tz), endsAt: zonedToUtc("2026-12-10", `1${4 + i}:30`, tz) }));
    expect(generateSlots(base({ busy, dailyBookingLimit: 2 }))).toEqual([]);
    expect(generateSlots(base({ busy, dailyBookingLimit: 3 })).length).toBeGreaterThan(0);
  });
  it("isSlotAvailable rejects forged off-grid times", () => {
    expect(isSlotAvailable(base(), new Date("2026-12-10T09:00:00Z"))).toBe(true);
    expect(isSlotAvailable(base(), new Date("2026-12-10T09:07:00Z"))).toBe(false);
    expect(isSlotAvailable(base(), new Date("2026-12-10T03:00:00Z"))).toBe(false);
  });
});
