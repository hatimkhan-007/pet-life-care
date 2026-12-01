import type { Request } from "express";
import { prisma } from "../db";

const SENSITIVE = /pass|token|secret|hash/i;
function scrub(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(scrub);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, SENSITIVE.test(k) ? "[redacted]" : scrub(x)]));
  return v;
}
/** Append an audit entry. Never throws into the request path. Metadata is scrubbed of secrets. */
export async function audit(req: Request | null, action: string, entityType: string, entityId?: string | null, metadata: Record<string, unknown> = {}, actor?: { id?: string; email?: string }) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: actor?.id ?? req?.auth?.userId ?? null,
        actorEmail: actor?.email ?? req?.auth?.email ?? null,
        action, entityType, entityId: entityId ?? null,
        metadata: scrub(metadata) as object,
        ip: req?.ip ?? null,
        userAgent: req?.get("user-agent")?.slice(0, 250) ?? null,
      },
    });
  } catch (e) { console.error("audit write failed", (e as Error).message); }
}
