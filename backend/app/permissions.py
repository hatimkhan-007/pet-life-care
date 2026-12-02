"""Permission keys, role names and the default role -> permission matrix."""
from __future__ import annotations

PERMISSIONS: tuple[str, ...] = (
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
)

ROLE_NAMES: tuple[str, ...] = ("SUPER_ADMIN", "ADMIN", "RECEPTIONIST", "VETERINARIAN")

# Default matrix. Seeded into the DB; the DB is the runtime source of truth.
ROLE_PERMISSIONS: dict[str, tuple[str, ...]] = {
    "SUPER_ADMIN": PERMISSIONS,
    "ADMIN": tuple(p for p in PERMISSIONS if p != "users:manage"),
    "RECEPTIONIST": (
        "dashboard:read",
        "appointments:read",
        "appointments:write",
        "customers:read",
        "customers:write",
        "pets:read",
        "pets:write",
        "messages:manage",
        "whatsapp:manage",
    ),
    "VETERINARIAN": (
        "dashboard:read",
        "appointments:read",
        "appointments:write",
        "customers:read",
        "pets:read",
        "pets:write",
        "pets:notes",
    ),
}
