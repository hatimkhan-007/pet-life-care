import { describe, it, expect } from "vitest";
import { normalizePhone, whatsappLink, maskPhone } from "../../src/utils/phone";

describe("normalizePhone", () => {
  it("converts local Pakistani format", () => expect(normalizePhone("0321 1234567")).toBe("923211234567"));
  it("accepts +92 format", () => expect(normalizePhone("+92 321-1234567")).toBe("923211234567"));
  it("accepts 0092 prefix", () => expect(normalizePhone("0092 321 1234567")).toBe("923211234567"));
  it("rejects letters", () => expect(normalizePhone("abc123")).toBeNull());
  it("rejects too short", () => expect(normalizePhone("0123")).toBeNull());
  it("rejects too long", () => expect(normalizePhone("+1234567890123456")).toBeNull());
  it("rejects script injection", () => expect(normalizePhone("<script>")).toBeNull());
});
describe("whatsappLink / maskPhone", () => {
  it("builds wa.me link with encoded text", () => expect(whatsappLink("923211234567", "Hi there & you")).toBe("https://wa.me/923211234567?text=Hi%20there%20%26%20you"));
  it("masks digits", () => expect(maskPhone("923211234567")).toBe("**********67"));
});
