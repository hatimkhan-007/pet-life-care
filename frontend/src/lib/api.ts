/**
 * API client. Auth uses HttpOnly cookies (never localStorage). For state-changing requests the CSRF token
 * (readable, non-HttpOnly cookie) is echoed in the X-CSRF-Token header.
 */
const BASE = import.meta.env.VITE_API_BASE ?? "/api/v1";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: { field: string; message: string }[]) { super(message); }
}

const readCookie = (name: string) => document.cookie.split("; ").find((c) => c.startsWith(name + "="))?.split("=")[1];

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; form?: FormData; query?: Record<string, string | number | undefined | null> } = {}): Promise<T> {
  const method = opts.method ?? "GET";
  const url = new URL(BASE + path, window.location.origin);
  for (const [k, v] of Object.entries(opts.query ?? {})) if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  const headers: Record<string, string> = { Accept: "application/json" };
  if (method !== "GET") { const t = readCookie("plc_csrf"); if (t) headers["X-CSRF-Token"] = decodeURIComponent(t); }
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) { headers["Content-Type"] = "application/json"; body = JSON.stringify(opts.body); }
  let res: Response;
  try { res = await fetch(url, { method, headers, body, credentials: "include" }); }
  catch { throw new ApiError(0, "NETWORK", "Cannot reach the server. Please check your connection and try again."); }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data?.error?.code ?? "ERROR", data?.error?.message ?? "Something went wrong", data?.error?.details);
  return data as T;
}
export const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
