import { z } from "zod";

const bool = z.enum(["true", "false"]).default("false").transform((v) => v === "true");

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  FRONTEND_URL: z.string().url().default("http://localhost:5173"),
  BACKEND_URL: z.string().url().default("http://localhost:4000"),
  /** Extra allowed CORS origins, comma separated. */
  CORS_ORIGINS: z.string().default(""),
  COOKIE_SECURE: bool,
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  UPLOAD_DIR: z.string().default("./uploads"),
  MAX_UPLOAD_MB: z.coerce.number().min(0.1).max(20).default(5),
  SESSION_TTL_HOURS: z.coerce.number().min(1).max(24 * 30).default(12),

  // Optional integrations — everything below may stay empty.
  WHATSAPP_PHONE_NUMBER: z.string().optional(),
  WHATSAPP_ACCESS_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  EMAIL_HOST: z.string().optional(),
  EMAIL_PORT: z.coerce.number().int().optional(),
  EMAIL_USER: z.string().optional(),
  EMAIL_PASSWORD: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  GEOCODER_USER_AGENT: z.string().default("PetLifeCare/1.0 (admin geocoding)"),

  SEED_ADMIN_EMAIL: z.string().email().optional(),
  SEED_ADMIN_PASSWORD: z.string().optional(),
});

export type Env = z.infer<typeof schema> & { isProd: boolean; corsOrigins: string[]; cookieSecure: boolean };

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment configuration:\n${msg}`);
  }
  const e = parsed.data;
  const isProd = e.NODE_ENV === "production";
  if (isProd && /change[-_ ]?me|example|secret/i.test(e.SESSION_SECRET)) {
    throw new Error("SESSION_SECRET looks like a placeholder; generate a random value for production.");
  }
  const corsOrigins = [e.FRONTEND_URL, ...e.CORS_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean)].map((o) => o.replace(/\/$/, ""));
  return { ...e, isProd, corsOrigins, cookieSecure: isProd ? true : e.COOKIE_SECURE };
}
