import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { PawPrint } from "lucide-react";
import { Seo } from "@/components/common/Seo";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { useAuth } from "@/context/AuthContext";
import { api, errMsg } from "@/lib/api";

export default function Login() {
  const { user, login } = useAuth();
  const nav = useNavigate(); const loc = useLocation();
  const { register, handleSubmit } = useForm<{ email: string; password: string }>();
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false); const [sent, setSent] = useState(false);
  if (user) return <Navigate to="/admin" replace />;
  return (
    <div className="grid min-h-screen place-items-center bg-cream px-4">
      <Seo title="Staff sign in — Pet Life Care" noindex />
      <div className="w-full max-w-sm rounded-lg border border-border bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-2 text-primary"><PawPrint /><span className="font-bold">Pet Life Care · Staff</span></div>
        {forgot ? (
          <form className="space-y-4" onSubmit={handleSubmit(async (v) => { await api("/auth/forgot-password", { method: "POST", body: { email: v.email } }).catch(() => undefined); setSent(true); })}>
            <Field label="Your e-mail" htmlFor="femail"><Input id="femail" type="email" required {...register("email")} /></Field>
            {sent && <p role="status" className="text-sm text-primary">If that account exists, a reset link has been sent.</p>}
            <Button type="submit" className="w-full">Send reset link</Button><button type="button" className="text-sm underline" onClick={() => setForgot(false)}>Back to sign in</button>
          </form>
        ) : (
          <form className="space-y-4" onSubmit={handleSubmit(async (v) => { setBusy(true); setErr(null); try { await login(v.email, v.password); nav((loc.state as { from?: string } | null)?.from ?? "/admin", { replace: true }); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); } })}>
            <Field label="E-mail" htmlFor="email"><Input id="email" type="email" autoComplete="username" required {...register("email")} /></Field>
            <Field label="Password" htmlFor="password"><Input id="password" type="password" autoComplete="current-password" required {...register("password")} /></Field>
            {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
            <Button type="submit" className="w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
            <button type="button" className="text-sm underline" onClick={() => setForgot(true)}>Forgot password?</button>
          </form>
        )}
      </div>
    </div>
  );
}
