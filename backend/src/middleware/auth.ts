import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db";
import { sha256, safeEqual } from "../utils/crypto";
import { forbidden, unauthorized } from "../utils/errors";
import { ROLE_PERMISSIONS, type Permission, type RoleName } from "../config/permissions";

export const SESSION_COOKIE = "plc_session";
export const CSRF_COOKIE = "plc_csrf";

/** Loads the server-side session; attaches req.auth. Permissions come from the DB role matrix. */
export async function loadSession(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[SESSION_COOKIE];
    if (typeof token !== "string" || token.length < 20) return next();
    const s = await prisma.session.findUnique({
      where: { tokenHash: sha256(token) },
      include: { user: { include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } } } },
    });
    if (!s || s.revokedAt || s.expiresAt < new Date() || !s.user.isActive || s.user.deletedAt) return next();
    const roles = s.user.roles.map((r) => r.role.name);
    const dbPerms = s.user.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.key));
    const perms = (dbPerms.length ? dbPerms : roles.flatMap((r) => ROLE_PERMISSIONS[r as RoleName] ?? [])) as Permission[];
    req.auth = { userId: s.userId, sessionId: s.id, email: s.user.email, fullName: s.user.fullName, roles, permissions: [...new Set(perms)] };
    (req as any)._csrfHash = s.csrfHash;
    next();
  } catch (e) { next(e); }
}

export const requireAuth = (req: Request, _res: Response, next: NextFunction) => (req.auth ? next() : next(unauthorized()));

/** Server-stored CSRF token: header must hash to the value saved on the session. */
export function requireCsrf(req: Request, _res: Response, next: NextFunction) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const header = req.get("x-csrf-token");
  const stored: string | undefined = (req as any)._csrfHash;
  if (!header || !stored || !safeEqual(sha256(header), stored)) return next(forbidden("Invalid or missing CSRF token"));
  next();
}

export const requirePermission = (...needed: Permission[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.auth) return next(unauthorized());
  return needed.every((p) => req.auth!.permissions.includes(p)) ? next() : next(forbidden());
};
export const can = (req: Request, p: Permission) => !!req.auth?.permissions.includes(p);
