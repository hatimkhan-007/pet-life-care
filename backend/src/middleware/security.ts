import type { Express, NextFunction, Request, Response } from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import type { Env } from "../config/env";
import { forbidden } from "../utils/errors";

export function applySecurity(app: Express, env: Env) {
  app.disable("x-powered-by");
  if (env.TRUST_PROXY > 0) app.set("trust proxy", env.TRUST_PROXY);
  app.use(helmet({
    contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"], formAction: ["'none'"] } },
    crossOriginResourcePolicy: { policy: "cross-origin" }, // uploaded public images are loaded by the SPA origin
    referrerPolicy: { policy: "no-referrer" },
    hsts: env.isProd ? { maxAge: 15552000, includeSubDomains: true } : false,
  }));
  app.use(cors({
    origin(origin, cb) { cb(null, !origin || env.corsOrigins.includes(origin)); },
    credentials: true, methods: ["GET", "POST", "PUT", "PATCH", "DELETE"], allowedHeaders: ["Content-Type", "X-CSRF-Token"], maxAge: 600,
  }));
}

/** Reject state-changing requests whose Origin is not on the allowlist (defence-in-depth CSRF layer). */
export const originGuard = (env: Env) => (req: Request, _res: Response, next: NextFunction) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.get("origin");
  if (origin && !env.corsOrigins.includes(origin.replace(/\/$/, ""))) return next(forbidden("Origin not allowed"));
  next();
};

const limiter = (windowMs: number, limit: number, message: string) =>
  rateLimit({ windowMs, limit, standardHeaders: "draft-7", legacyHeaders: false, message: { error: { code: "RATE_LIMITED", message } } });

export const globalLimiter = limiter(15 * 60_000, 600, "Too many requests, please slow down.");
export const loginLimiter = limiter(15 * 60_000, 10, "Too many sign-in attempts. Try again in 15 minutes.");
export const publicWriteLimiter = limiter(60 * 60_000, 20, "Too many submissions from this network. Please try again later.");
export const lookupLimiter = limiter(15 * 60_000, 15, "Too many lookups. Please try again later.");
export const geocodeLimiter = limiter(60_000, 10, "Geocoding rate limit reached.");
export const passwordResetLimiter = limiter(60 * 60_000, 5, "Too many reset requests.");
