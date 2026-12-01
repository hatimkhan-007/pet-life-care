"""FastAPI dependencies: server-side session, CSRF and permission checks."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable, Optional

from fastapi import Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session as DbSession, joinedload, selectinload

from .db import get_db
from .models import Role, RolePermission, Session, User, UserRole
from .permissions import ROLE_PERMISSIONS
from .utils.crypto import safe_equal, sha256
from .utils.errors import forbidden, unauthorized
from .utils.time import utcnow

SESSION_COOKIE = "plc_session"
CSRF_COOKIE = "plc_csrf"


@dataclass
class Auth:
    user_id: str
    session_id: str
    email: str
    full_name: str
    roles: list[str]
    permissions: list[str]
    csrf_hash: str = field(repr=False, default="")

    def can(self, perm: str) -> bool:
        return perm in self.permissions


def load_session(request: Request, db: DbSession = Depends(get_db)) -> Optional[Auth]:
    """Loads the server-side session. Permissions come from the DB role matrix."""
    token = request.cookies.get(SESSION_COOKIE)
    if not isinstance(token, str) or len(token) < 20:
        return None
    s = db.execute(
        select(Session)
        .where(Session.token_hash == sha256(token))
        .options(
            joinedload(Session.user)
            .selectinload(User.roles)
            .joinedload(UserRole.role)
            .selectinload(Role.permissions)
            .joinedload(RolePermission.permission)
        )
    ).unique().scalar_one_or_none()
    if s is None or s.revoked_at or s.expires_at < utcnow() or not s.user.is_active or s.user.deleted_at:
        return None
    roles = [ur.role.name for ur in s.user.roles]
    db_perms = [rp.permission.key for ur in s.user.roles for rp in ur.role.permissions]
    perms = db_perms if db_perms else [p for r in roles for p in ROLE_PERMISSIONS.get(r, ())]
    return Auth(
        user_id=s.user_id, session_id=s.id, email=s.user.email, full_name=s.user.full_name,
        roles=roles, permissions=list(dict.fromkeys(perms)), csrf_hash=s.csrf_hash,
    )


def require_auth(auth: Optional[Auth] = Depends(load_session)) -> Auth:
    if auth is None:
        raise unauthorized()
    return auth


def require_csrf(request: Request, auth: Auth = Depends(require_auth)) -> Auth:
    """Server-stored CSRF token: the header must hash to the value saved on the session."""
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return auth
    header = request.headers.get("x-csrf-token")
    if not header or not auth.csrf_hash or not safe_equal(sha256(header), auth.csrf_hash):
        raise forbidden("Invalid or missing CSRF token")
    return auth


def requires(*needed: str) -> Callable[..., Auth]:
    """Dependency factory: authenticated + CSRF-checked + holding every listed permission."""
    def dep(auth: Auth = Depends(require_csrf)) -> Auth:
        if not all(p in auth.permissions for p in needed):
            raise forbidden()
        return auth
    return dep
