import { describe, it, expect } from "vitest";
import { zonedToUtc, localDateString, dayOfWeek, addDays, isValidDateString } from "../../src/utils/time";

describe("time utils (Asia/Karachi = UTC+5, no DST)", () => {
  it("converts local wall time to UTC", () => expect(zonedToUtc("2026-12-10", "14:00", "Asia/Karachi").toISOString()).toBe("2026-12-10T09:00:00.000Z"));
  it("handles a DST zone", () => expect(zonedToUtc("2026-07-01", "12:00", "America/New_York").toISOString()).toBe("2026-07-01T16:00:00.000Z"));
  it("local date rolls over after 19:00Z", () => expect(localDateString(new Date("2026-12-10T20:00:00Z"), "Asia/Karachi")).toBe("2026-12-11"));
  it("day of week", () => expect(dayOfWeek("2026-11-29")).toBe(0));
  it("addDays crosses month", () => expect(addDays("2026-12-30", 3)).toBe("2027-01-02"));
  it("validates dates", () => { expect(isValidDateString("2026-02-30")).toBe(false); expect(isValidDateString("2026-02-28")).toBe(true); });
});
