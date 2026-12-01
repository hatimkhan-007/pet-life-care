import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { hoursSummary, fmtTime12 } from "@/lib/format";
import { VetIllustration } from "@/components/common/VetIllustration";
import { Badge } from "@/components/ui/badge";

describe("format helpers", () => {
  it("formats 12-hour time", () => { expect(fmtTime12("14:00")).toBe("2:00 PM"); expect(fmtTime12("00:30")).toBe("12:30 AM"); });
  it("groups identical days", () => {
    const h = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ dayOfWeek: d, opensAt: "14:00", closesAt: "22:00", isClosed: false }));
    expect(hoursSummary(h)).toEqual(["Mon–Sun: 2:00 PM – 10:00 PM"]);
  });
  it("shows closed days separately", () => {
    const h = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ dayOfWeek: d, opensAt: "14:00", closesAt: "22:00", isClosed: d === 0 }));
    expect(hoursSummary(h)).toEqual(["Mon–Sat: 2:00 PM – 10:00 PM", "Sun: Closed"]);
  });
});
describe("components", () => {
  it("vet illustration is labelled as an illustration", () => { render(<VetIllustration />); expect(screen.getByRole("img").getAttribute("aria-label")).toMatch(/illustration/i); });
  it("badge renders text", () => { render(<Badge>Pending</Badge>); expect(screen.getByText("Pending")).toBeTruthy(); });
});
