import express from "express";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import path from "node:path";
import type { Env } from "./config/env";
import { applySecurity, globalLimiter, originGuard } from "./middleware/security";
import { errorHandler, notFoundHandler } from "./middleware/errors";
import { publicRouter } from "./routes/public";
import { authRouter } from "./routes/auth";
import { adminRouter } from "./routes/admin";
import { prisma } from "./db";

export function createApp(env: Env) {
  const app = express();
  applySecurity(app, env);
  if (env.NODE_ENV !== "test") app.use(morgan(env.isProd ? "combined" : "dev"));
  app.use(globalLimiter);
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use(originGuard(env));

  // Public uploads: static, no directory listing, nosniff, never executed.
  app.use("/uploads", express.static(path.resolve(env.UPLOAD_DIR), { index: false, dotfiles: "deny", fallthrough: false, setHeaders: (res) => { res.setHeader("X-Content-Type-Options", "nosniff"); res.setHeader("Cache-Control", "public, max-age=86400"); } }));

  app.get("/api/v1/health", async (_req, res) => {
    try { await prisma.$queryRaw`SELECT 1`; res.json({ status: "ok" }); } catch { res.status(503).json({ status: "degraded" }); }
  });
  app.use("/api/v1/public", publicRouter);
  app.use("/api/v1/auth", authRouter(env));
  app.use("/api/v1/admin", adminRouter(env));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
