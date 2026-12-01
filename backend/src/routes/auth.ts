import { Router } from "express";
import { ah } from "../utils/asyncHandler";
import { validate } from "../middleware/validate";
import { loginLimiter, passwordResetLimiter } from "../middleware/security";
import { loadSession, requireAuth, requireCsrf } from "../middleware/auth";
import { changePasswordSchema, forgotSchema, loginSchema, resetSchema } from "../validators/auth";
import * as auth from "../services/auth";
import type { Env } from "../config/env";
import { sendEmail, emailConfigured } from "../integrations/email";
import { audit } from "../services/audit";

export function authRouter(env: Env) {
  const r = Router();
  r.post("/login", loginLimiter, validate(loginSchema), ah(async (req, res) => {
    await auth.login(req, res, env, req.body.email, req.body.password);
    res.json({ ok: true });
  }));
  r.get("/me", loadSession, requireAuth, (req, res) => res.json({ user: { id: req.auth!.userId, email: req.auth!.email, fullName: req.auth!.fullName, roles: req.auth!.roles, permissions: req.auth!.permissions } }));
  r.post("/logout", loadSession, requireCsrf, ah(async (req, res) => { await auth.logout(req, res); res.json({ ok: true }); }));
  r.post("/change-password", loadSession, requireAuth, requireCsrf, validate(changePasswordSchema), ah(async (req, res) => {
    await auth.changePassword(req, req.body.currentPassword, req.body.newPassword);
    res.json({ ok: true });
  }));
  // Always answers identically so e-mail addresses cannot be enumerated.
  r.post("/forgot-password", passwordResetLimiter, validate(forgotSchema), ah(async (req, res) => {
    const t = await auth.createResetToken(req.body.email);
    if (t) {
      const link = `${env.FRONTEND_URL}/admin/reset-password?token=${encodeURIComponent(t.token)}`;
      if (emailConfigured()) await sendEmail(t.user.email, "Reset your Pet Life Care password", `Use this link within 30 minutes:\n${link}`);
      else console.warn(`[password reset] E-mail is not configured. Operator can deliver this link manually: ${link}`);
      await audit(req, "auth.reset_requested", "User", t.user.id, {}, { id: t.user.id, email: t.user.email });
    }
    res.json({ message: "If that account exists, a reset link has been sent." });
  }));
  r.post("/reset-password", passwordResetLimiter, validate(resetSchema), ah(async (req, res) => {
    await auth.consumeResetToken(req.body.token, req.body.newPassword);
    res.json({ ok: true });
  }));
  return r;
}
