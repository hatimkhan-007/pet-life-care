import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import { prisma } from "../db";
import type { Env } from "../config/env";
import { randomToken, sha256 } from "../utils/crypto";
import { AppError, unauthorized } from "../utils/errors";
import { CSRF_COOKIE, SESSION_COOKIE } from "../middleware/auth";
import { audit } from "./audit";

export const BCRYPT_COST = 12;
const MAX_FAILS = 5;
const LOCK_MIN = 15;
// Pre-computed hash so unknown e-mails cost the same time as wrong passwords.
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", BCRYPT_COST);

export const hashPassword = (p: string) => bcrypt.hash(p, BCRYPT_COST);

function cookieOpts(env: Env, maxAgeMs: number, httpOnly: boolean) {
  return { httpOnly, secure: env.cookieSecure, sameSite: "strict" as const, path: "/", maxAge: maxAgeMs };
}

export async function login(req: Request, res: Response, env: Env, email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email }, include: { roles: { include: { role: true } } } });
  const generic = () => new AppError(401, "INVALID_CREDENTIALS", "Incorrect e-mail or password");
  if (!user || user.deletedAt || !user.isActive) { await bcrypt.compare(password, DUMMY_HASH); await audit(req, "auth.login_failed", "User", null, { email }, { email }); throw generic(); }
  if (user.lockedUntil && user.lockedUntil > new Date()) { await audit(req, "auth.login_locked", "User", user.id, {}, { id: user.id, email }); throw new AppError(429, "ACCOUNT_LOCKED", "Too many failed attempts. Try again later."); }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    const fails = user.failedLogins + 1;
    await prisma.user.update({ where: { id: user.id }, data: { failedLogins: fails, lockedUntil: fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MIN * 60_000) : null } });
    await audit(req, "auth.login_failed", "User", user.id, { attempts: fails }, { id: user.id, email });
    throw generic();
  }
  const token = randomToken(), csrf = randomToken(24);
  const ttl = env.SESSION_TTL_HOURS * 3600_000;
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } }),
    prisma.session.create({ data: { userId: user.id, tokenHash: sha256(token), csrfHash: sha256(csrf), ip: req.ip ?? null, userAgent: req.get("user-agent")?.slice(0, 250) ?? null, expiresAt: new Date(Date.now() + ttl) } }),
  ]);
  res.cookie(SESSION_COOKIE, token, cookieOpts(env, ttl, true));
  res.cookie(CSRF_COOKIE, csrf, cookieOpts(env, ttl, false)); // readable by the SPA to echo in X-CSRF-Token
  await audit(req, "auth.login", "User", user.id, {}, { id: user.id, email });
  return user.id;
}

export async function logout(req: Request, res: Response) {
  if (req.auth) {
    await prisma.session.update({ where: { id: req.auth.sessionId }, data: { revokedAt: new Date() } });
    await audit(req, "auth.logout", "User", req.auth.userId);
  }
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  res.clearCookie(CSRF_COOKIE, { path: "/" });
}

export async function changePassword(req: Request, current: string, next: string) {
  if (!req.auth) throw unauthorized();
  const u = await prisma.user.findUniqueOrThrow({ where: { id: req.auth.userId } });
  if (!(await bcrypt.compare(current, u.passwordHash))) throw new AppError(400, "WRONG_PASSWORD", "Current password is incorrect");
  await prisma.$transaction([
    prisma.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(next) } }),
    prisma.session.updateMany({ where: { userId: u.id, id: { not: req.auth.sessionId }, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  await audit(req, "auth.password_changed", "User", u.id);
}

/** Creates a one-time reset token. Delivery is by e-mail only when SMTP is configured; otherwise it is logged for the operator. */
export async function createResetToken(email: string) {
  const u = await prisma.user.findUnique({ where: { email } });
  if (!u || !u.isActive || u.deletedAt) return null;
  const token = randomToken();
  await prisma.passwordResetToken.create({ data: { userId: u.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 30 * 60_000) } });
  return { user: u, token };
}

export async function consumeResetToken(token: string, newPassword: string) {
  const t = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!t || t.usedAt || t.expiresAt < new Date()) throw new AppError(400, "INVALID_TOKEN", "This reset link is invalid or has expired");
  await prisma.$transaction([
    prisma.passwordResetToken.update({ where: { id: t.id }, data: { usedAt: new Date() } }),
    prisma.user.update({ where: { id: t.userId }, data: { passwordHash: await hashPassword(newPassword), failedLogins: 0, lockedUntil: null } }),
    prisma.session.updateMany({ where: { userId: t.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
  ]);
  await audit(null, "auth.password_reset", "User", t.userId, {}, { id: t.userId });
}
