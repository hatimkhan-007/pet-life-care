import { describe, it, expect } from "vitest";
import { publicBookingSchema, contactSchema, changeRequestSchema } from "../../src/validators/booking";
import { strongPassword } from "../../src/validators/auth";
import { openingHoursSchema, settingsSchema, locationSchema } from "../../src/validators/admin";
import { loadEnv } from "../../src/config/env";

const valid = {
  customer: { fullName: "Test Owner", phone: "0300 0000000" },
  pet: { name: "Rex", species: "DOG" },
  serviceId: "11111111-1111-4111-8111-111111111111",
  startsAt: "2026-12-10T09:00:00.000Z",
};
describe("booking validator", () => {
  it("accepts a valid booking and normalises phone", () => {
    const r = publicBookingSchema.safeParse(valid);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.customer.phone).toBe("923000000000");
  });
  it("rejects bad species, phone and honeypot", () => {
    expect(publicBookingSchema.safeParse({ ...valid, pet: { name: "x", species: "DRAGON" } }).success).toBe(false);
    expect(publicBookingSchema.safeParse({ ...valid, customer: { fullName: "Test", phone: "nope" } }).success).toBe(false);
    expect(publicBookingSchema.safeParse({ ...valid, website: "http://spam" }).success).toBe(false);
  });
  it("rejects non-UUID service id and naive datetime", () => {
    expect(publicBookingSchema.safeParse({ ...valid, serviceId: "1 OR 1=1" }).success).toBe(false);
    expect(publicBookingSchema.safeParse({ ...valid, startsAt: "2026-12-10 14:00" }).success).toBe(false);
  });
  it("reschedule requires new time", () => {
    expect(changeRequestSchema.safeParse({ reference: "plc-aaaaaa", phone: "0300 0000000", type: "RESCHEDULE" }).success).toBe(false);
    expect(changeRequestSchema.safeParse({ reference: "plc-aaaaaa", phone: "0300 0000000", type: "CANCEL" }).success).toBe(true);
  });
  it("contact form requires a real message", () => {
    expect(contactSchema.safeParse({ name: "Al", email: "a@b.co", message: "short" }).success).toBe(false);
    expect(contactSchema.safeParse({ name: "Ali", email: "a@b.co", message: "Hello, I have a question." }).success).toBe(true);
  });
});
describe("password policy", () => {
  it("enforces strength", () => {
    expect(strongPassword.safeParse("short1A").success).toBe(false);
    expect(strongPassword.safeParse("alllowercase12345").success).toBe(false);
    expect(strongPassword.safeParse("Str0ngPassphrase!").success).toBe(true);
  });
});
describe("admin validators", () => {
  const day = (d: number) => ({ dayOfWeek: d, opensAt: "14:00", closesAt: "22:00", isClosed: false });
  it("opening hours need 7 valid days", () => {
    expect(openingHoursSchema.safeParse([0, 1, 2, 3, 4, 5, 6].map(day)).success).toBe(true);
    expect(openingHoursSchema.safeParse([0, 1].map(day)).success).toBe(false);
    expect(openingHoursSchema.safeParse([0, 1, 2, 3, 4, 5].map(day).concat({ ...day(6), closesAt: "10:00" })).success).toBe(false);
  });
  it("settings validates timezone, whatsapp number and slot interval", () => {
    expect(settingsSchema.safeParse({ timezone: "Mars/Base" }).success).toBe(false);
    expect(settingsSchema.safeParse({ timezone: "Asia/Karachi", slotIntervalMinutes: 25 }).success).toBe(false);
    const r = settingsSchema.safeParse({ whatsappNumber: "+92 300 0000000" });
    expect(r.success && r.data.whatsappNumber).toBe("923000000000");
  });
  it("location bounds", () => {
    expect(locationSchema.safeParse({ label: "Clinic", address: "Raiwind Road", latitude: 91, longitude: 74 }).success).toBe(false);
    expect(locationSchema.safeParse({ label: "Clinic", address: "Raiwind Road", latitude: 31.4, longitude: 74.2 }).success).toBe(true);
  });
});
describe("env", () => {
  const ok = { DATABASE_URL: "postgresql://u:p@h/db", SESSION_SECRET: "x".repeat(40) };
  it("loads defaults", () => { const e = loadEnv(ok); expect(e.PORT).toBe(4000); expect(e.isProd).toBe(false); });
  it("fails without secrets", () => { expect(() => loadEnv({})).toThrow(); expect(() => loadEnv({ ...ok, SESSION_SECRET: "short" })).toThrow(); });
  it("production forces secure cookies and rejects placeholder secret", () => {
    expect(loadEnv({ ...ok, NODE_ENV: "production" }).cookieSecure).toBe(true);
    expect(() => loadEnv({ ...ok, NODE_ENV: "production", SESSION_SECRET: "change-me-".repeat(5) })).toThrow();
  });
});
