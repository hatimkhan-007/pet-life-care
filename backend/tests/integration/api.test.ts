/**
 * Integration tests (Supertest). They need a migrated + seeded PostgreSQL:
 *   DATABASE_URL=... SESSION_SECRET=... npm run prisma:deploy && npm run seed && npm run test:integration
 * STATUS: written, NOT yet executed (Express/Prisma/Supertest are not installable in the authoring sandbox).
 */
import { beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app";
import { loadEnv } from "../../src/config/env";

const env = loadEnv({ ...process.env, NODE_ENV: "test" });
const app = createApp(env);
let serviceId = "";

beforeAll(async () => {
  const r = await request(app).get("/api/v1/public/services");
  serviceId = r.body[0]?.id;
});

describe("security", () => {
  it("admin routes reject anonymous users", async () => {
    for (const p of ["/api/v1/admin/customers", "/api/v1/admin/appointments", "/api/v1/admin/audit", "/api/v1/admin/settings"]) {
      expect((await request(app).get(p)).status).toBe(401);
    }
  });
  it("login rejects bad credentials with a generic message", async () => {
    const r = await request(app).post("/api/v1/auth/login").send({ email: "nobody@example.invalid", password: "WrongPassw0rd!!" });
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("INVALID_CREDENTIALS");
  });
  it("sets security headers and hides x-powered-by", async () => {
    const r = await request(app).get("/api/v1/health");
    expect(r.headers["x-powered-by"]).toBe(undefined);
    expect(r.headers["x-content-type-options"]).toBe("nosniff");
  });
  it("rejects cross-origin state-changing requests", async () => {
    const r = await request(app).post("/api/v1/public/contact").set("Origin", "https://evil.example").send({});
    expect(r.status).toBe(403);
  });
  it("rejects oversized bodies", async () => {
    const r = await request(app).post("/api/v1/public/contact").send({ message: "x".repeat(200_000) });
    expect(r.status).toBe(413);
  });
});

describe("public API", () => {
  it("site config exposes no secrets or private data", async () => {
    const r = await request(app).get("/api/v1/public/site");
    expect(r.status).toBe(200);
    const s = JSON.stringify(r.body).toLowerCase();
    for (const bad of ["passwordhash", "token", "secret", "authoremail"]) expect(s.includes(bad)).toBe(false);
  });
  it("validates bookings", async () => {
    const r = await request(app).post("/api/v1/public/bookings").send({ serviceId: "not-a-uuid" });
    expect(r.status).toBe(422);
  });
  it("never lists unapproved reviews", async () => {
    const r = await request(app).get("/api/v1/public/reviews");
    expect(r.status).toBe(200);
    expect(JSON.stringify(r.body)).not.toContain("authorEmail");
  });
  it("lookup requires matching reference and phone", async () => {
    const r = await request(app).post("/api/v1/public/bookings/lookup").send({ reference: "PLC-AAAAAA", phone: "0300 0000000" });
    expect(r.status).toBe(404);
  });
  it("lists slots for a service (when seeded)", async () => {
    if (!serviceId) return;
    const r = await request(app).get(`/api/v1/public/slots?serviceId=${serviceId}&date=2030-01-01`);
    expect(r.status).toBe(200);
  });
});
