import { ROLE_PERMISSIONS, type Permission, type RoleName } from "../config/permissions";

/** Pure RBAC check against the default matrix (runtime uses permissions loaded onto the session). */
export function hasPermission(roles: readonly string[], perm: Permission): boolean {
  return roles.some((r) => (ROLE_PERMISSIONS[r as RoleName] ?? []).includes(perm));
}
export function permissionsFor(roles: readonly string[]): Permission[] {
  const set = new Set<Permission>();
  for (const r of roles) for (const p of ROLE_PERMISSIONS[r as RoleName] ?? []) set.add(p);
  return [...set];
}
