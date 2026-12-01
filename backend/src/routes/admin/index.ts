import { Router } from "express";
import { loadSession, requireAuth, requireCsrf } from "../../middleware/auth";
import { appointmentsRouter } from "./appointments";
import { peopleRouter } from "./people";
import { contentRouter } from "./content";
import { systemRouter } from "./system";
import type { Env } from "../../config/env";

/** Everything under /api/v1/admin requires a valid session AND a CSRF token on writes; each route adds its own permission. */
export function adminRouter(env: Env) {
  const r = Router();
  r.use(loadSession, requireAuth, requireCsrf);
  r.use("/appointments", appointmentsRouter);
  r.use(peopleRouter);
  r.use(contentRouter);
  r.use(systemRouter(env));
  return r;
}
