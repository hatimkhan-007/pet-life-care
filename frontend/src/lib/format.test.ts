import { describe, expect, it } from "vitest";
import { fmtMoney, fmtTime12, hoursSummary } from "./format";

const day = (dayOfWeek: number, o = "14:00", c = "22:00", isClosed = false) => ({ dayOfWeek, opensAt: o, closesAt: c, isClosed });

describe("format helpers", () => {
  it("formats 12-hour times", () => { expect(fmtTime12("14:00")).toBe("2:00 PM"); expect(fmtTime12("00:30")).toBe("12:30 AM"); expect(fmtTime12("12:00")).toBe("12:00 PM"); });
  it("groups identical days into a range", () => expect(hoursSummary([0, 1, 2, 3, 4, 5, 6].map((d) => day(d)))).toEqual(["Mon–Sun: 2:00 PM – 10:00 PM"]));
  it("splits when a day differs", () => {
    const h = [0, 1, 2, 3, 4, 5, 6].map((d) => (d === 5 ? day(d, "09:00", "12:00") : day(d)));
    expect(hoursSummary(h)).toEqual(["Mon–Thu: 2:00 PM – 10:00 PM", "Fri: 9:00 AM – 12:00 PM", "Sat–Sun: 2:00 PM – 10:00 PM"]);
  });
  it("shows closed days", () => expect(hoursSummary([0, 1, 2, 3, 4, 5, 6].map((d) => day(d, "14:00", "22:00", d === 0)))).toEqual(["Mon–Sat: 2:00 PM – 10:00 PM", "Sun: Closed"]));
  it("money is null-safe", () => expect(fmtMoney(null)).toBe(null));
});
