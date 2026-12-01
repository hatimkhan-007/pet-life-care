"""Sign-in, sign-out, password change and reset (server-side sessions, hashed tokens, lockout)."""
from __future__ import annotations

from datetime import timedelta
from functools import lru_cache
from typing import Optional

import bcrypt
from fastapi import Request, Response
from sqlalchemy import select, update
from sqlalchemy.orm import Session as DbSession

from ..config import Env
from ..deps import CSRF_COOKIE, SESSION_COOKIE, Auth
from ..models import PasswordResetToken, Session, User
from ..security import client_ip
from ..utils.crypto import random_token, sha256
from ..utils.errors import AppError, unauthorized
from ..utils.time import utcnow
from .audit import audit

BCRYPT_COST = 12
MAX_FAILS = 5
LOCK_MIN = 15


def _pw(p: str) -> bytes:
    return p.encode("utf-8")[:72]  # bcrypt only uses the first 72 bytes


def hash_password(p: str) -> str:
    return bcrypt.hashpw(_pw(p), bcrypt.gensalt(BCRYPT_COST)).decode("ascii")


def verify_password(p: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(_pw(p), hashed.encode("ascii"))
    except ValueError:
        return False


@lru_cache(maxsize=1)
def _dummy_hash() -> str:
    # Unknown e-mails cost the same time as wrong passwords.
    return hash_password("dummy-password-for-timing")


def _set_cookie(response: Response, env: Env, key: str, value: str, max_age: int, http_only: bool) -> None:
    response.set_cookie(key, value, max_age=max_age, httponly=http_only, secure=env.cookie_secure, samesite="strict", path="/")


def login(db: DbSession, request: Request, response: Response, env: Env, email: str, password: str) -> str:
    user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()

    def generic() -> AppError:
        return AppError(401, "INVALID_CREDENTIALS", "Incorrect e-mail or password")

    if user is None or user.deleted_at or not user.is_active:
        verify_password(password, _dummy_hash())
        audit(request, "auth.login_failed", "User", None, {"email": email}, {"email": email})
        raise generic()
    if user.locked_until and user.locked_until > utcnow():
        audit(request, "auth.login_locked", "User", user.id, {}, {"id": user.id, "email": email})
        raise AppError(429, "ACCOUNT_LOCKED", "Too many failed attempts. Try again later.")
    if not verify_password(password, user.password_hash):
        fails = user.failed_logins + 1
        user.failed_logins = fails
        user.locked_until = utcnow() + timedelta(minutes=LOCK_MIN) if fails >= MAX_FAILS else None
        db.commit()
        audit(request, "auth.login_failed", "User", user.id, {"attempts": fails}, {"id": user.id, "email": email})
        raise generic()

    token, csrf = random_token(), random_token(24)
    ttl_s = int(env.SESSION_TTL_HOURS * 3600)
    user.failed_logins = 0
    user.locked_until = None
    user.last_login_at = utcnow()
    db.add(Session(
        user_id=user.id, token_hash=sha256(token), csrf_hash=sha256(csrf), ip=client_ip(request),
        user_agent=(request.headers.get("user-agent") or "")[:250] or None, expires_at=utcnow() + timedelta(seconds=ttl_s),
    ))
    db.commit()
    _set_cookie(response, env, SESSION_COOKIE, token, ttl_s, True)
    _set_cookie(response, env, CSRF_COOKIE, csrf, ttl_s, False)  # readable by the SPA to echo in X-CSRF-Token
    audit(request, "auth.login", "User", user.id, {}, {"id": user.id, "email": email})
    return user.id


def logout(db: DbSession, request: Request, response: Response, auth: Optional[Auth]) -> None:
    if auth:
        db.execute(update(Session).where(Session.id == auth.session_id).values(revoked_at=utcnow()))
        db.commit()
        audit(request, "auth.logout", "User", auth.user_id, auth=auth)
    response.delete_cookie(SESSION_COOKIE, path="/")
    response.delete_cookie(CSRF_COOKIE, path="/")


def change_password(db: DbSession, request: Request, auth: Optional[Auth], current: str, new: str) -> None:
    if auth is None:
        raise unauthorized()
    u = db.get(User, auth.user_id)
    if u is None or not verify_password(current, u.password_hash):
        raise AppError(400, "WRONG_PASSWORD", "Current password is incorrect")
    u.password_hash = hash_password(new)
    db.execute(update(Session).where(Session.user_id == u.id, Session.id != auth.session_id, Session.revoked_at.is_(None))
               .values(revoked_at=utcnow()))
    db.commit()
    audit(request, "auth.password_changed", "User", u.id, auth=auth)


def create_reset_token(db: DbSession, email: str) -> Optional[tuple[User, str]]:
    """One-time reset token. Delivery is by e-mail only when SMTP is configured; otherwise it is logged for the operator."""
    u = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if u is None or not u.is_active or u.deleted_at:
        return None
    token = random_token()
    db.add(PasswordResetToken(user_id=u.id, token_hash=sha256(token), expires_at=utcnow() + timedelta(minutes=30)))
    db.commit()
    return u, token


def consume_reset_token(db: DbSession, token: str, new_password: str) -> None:
    t = db.execute(select(PasswordResetToken).where(PasswordResetToken.token_hash == sha256(token))).scalar_one_or_none()
    if t is None or t.used_at or t.expires_at < utcnow():
        raise AppError(400, "INVALID_TOKEN", "This reset link is invalid or has expired")
    t.used_at = utcnow()
    u = db.get(User, t.user_id)
    assert u is not None
    u.password_hash = hash_password(new_password)
    u.failed_logins = 0
    u.locked_until = None
    db.execute(update(Session).where(Session.user_id == t.user_id, Session.revoked_at.is_(None)).values(revoked_at=utcnow()))
    db.commit()
    audit(None, "auth.password_reset", "User", t.user_id, {}, {"id": t.user_id})
