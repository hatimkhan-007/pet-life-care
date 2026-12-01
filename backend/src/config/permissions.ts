export const PERMISSIONS = [
  "dashboard:read",
  "appointments:read",
  "appointments:write",
  "customers:read",
  "customers:write",
  "pets:read",
  "pets:write",
  "pets:notes",
  "services:manage",
  "blog:manage",
  "reviews:moderate",
  "messages:manage",
  "media:manage",
  "settings:manage",
  "location:manage",
  "whatsapp:manage",
  "users:manage",
  "audit:read",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_NAMES = ["SUPER_ADMIN", "ADMIN", "RECEPTIONIST", "VETERINARIAN"] as const;
export type RoleName = (typeof ROLE_NAMES)[number];

/** Default role → permission matrix. Seeded into the DB; the DB is the runtime source of truth. */
export const ROLE_PERMISSIONS: Record<RoleName, readonly Permission[]> = {
  SUPER_ADMIN: PERMISSIONS,
  ADMIN: PERMISSIONS.filter((p) => p !== "users:manage"),
  RECEPTIONIST: [
    "dashboard:read",
    "appointments:read",
    "appointments:write",
    "customers:read",
    "customers:write",
    "pets:read",
    "pets:write",
    "messages:manage",
    "whatsapp:manage",
  ],
  VETERINARIAN: [
    "dashboard:read",
    "appointments:read",
    "appointments:write",
    "customers:read",
    "pets:read",
    "pets:write",
    "pets:notes",
  ],
};
