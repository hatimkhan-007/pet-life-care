import { describe, it, expect } from "vitest";
import { canTransition, isActive } from "../../src/domain/transitions";
import { renderTemplate } from "../../src/domain/template";
import { generateReference, REFERENCE_RE, safeEqual, sha256 } from "../../src/utils/crypto";
import { hasPermission } from "../../src/domain/access";

describe("status transitions", () => {
  it("allows legal moves", () => {
    expect(canTransition("PENDING", "CONFIRMED")).toBe(true);
    expect(canTransition("CONFIRMED", "COMPLETED")).toBe(true);
    expect(canTransition("CONFIRMED", "NO_SHOW")).toBe(true);
  });
  it("blocks illegal moves", () => {
    expect(canTransition("PENDING", "COMPLETED")).toBe(false);
    expect(canTransition("COMPLETED", "CANCELLED")).toBe(false);
    expect(canTransition("CANCELLED", "CONFIRMED")).toBe(false);
  });
  it("only pending/confirmed hold a slot", () => {
    expect(isActive("PENDING")).toBe(true);
    expect(isActive("REJECTED")).toBe(false);
  });
});
describe("template", () => {
  it("fills placeholders and blanks unknown ones", () => expect(renderTemplate("Hi {{ customerName }}, {{nope}}!", { customerName: "Ali" })).toBe("Hi Ali, !"));
});
describe("crypto", () => {
  it("references match pattern and are unique-ish", () => {
    const s = new Set(Array.from({ length: 500 }, generateReference));
    expect(s.size).toBe(500);
    for (const r of s) expect(REFERENCE_RE.test(r)).toBe(true);
  });
  it("safeEqual / sha256", () => {
    expect(safeEqual("a", "a")).toBe(true);
    expect(safeEqual("a", "ab")).toBe(false);
    expect(sha256("x")).toHaveLength(64);
  });
});
describe("RBAC", () => {
  it("receptionist can manage appointments but not read pet clinical notes", () => {
    expect(hasPermission(["RECEPTIONIST"], "appointments:write")).toBe(true);
    expect(hasPermission(["RECEPTIONIST"], "pets:notes")).toBe(false);
  });
  it("only super admin manages users", () => {
    expect(hasPermission(["ADMIN"], "users:manage")).toBe(false);
    expect(hasPermission(["SUPER_ADMIN"], "users:manage")).toBe(true);
  });
  it("veterinarian cannot edit settings; unknown role gets nothing", () => {
    expect(hasPermission(["VETERINARIAN"], "settings:manage")).toBe(false);
    expect(hasPermission(["HACKER"], "dashboard:read")).toBe(false);
  });
});
