"""Pure RBAC checks against the default matrix (runtime uses permissions loaded onto the session)."""
from __future__ import annotations

from typing import Iterable

from ..permissions import ROLE_PERMISSIONS


def has_permission(roles: Iterable[str], perm: str) -> bool:
    return any(perm in ROLE_PERMISSIONS.get(r, ()) for r in roles)


def permissions_for(roles: Iterable[str]) -> list[str]:
    out: list[str] = []
    for r in roles:
        for p in ROLE_PERMISSIONS.get(r, ()):
            if p not in out:
                out.append(p)
    return out
