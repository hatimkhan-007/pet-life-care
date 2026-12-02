"""Authentication: sign-in/out, current user, password change and reset."""
from __future__ import annotations

import logging
from typing import Any
from urllib.parse import quote

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

from ..config import get_env
from ..db import get_db
from ..deps import Auth, require_auth, require_csrf
from ..integrations.email import email_configured, send_email
from ..schemas.auth import ChangePasswordBody, ForgotBody, LoginBody, ResetBody
from ..security import login_limiter, password_reset_limiter
from ..services import auth as auth_service
from ..services.audit import audit

log = logging.getLogger("plc.auth")
router = APIRouter()


@router.post("/login", dependencies=[Depends(login_limiter.dependency())])
def login(request: Request, response: Response, body: LoginBody, db: Session = Depends(get_db)) -> dict[str, bool]:
    auth_service.login(db, request, response, get_env(), body.email, body.password)
    return {"ok": True}


@router.get("/me")
def me(auth: Auth = Depends(require_auth)) -> dict[str, Any]:
    return {"user": {"id": auth.user_id, "email": auth.email, "fullName": auth.full_name, "roles": auth.roles, "permissions": auth.permissions}}


@router.post("/logout")
def logout(request: Request, response: Response, auth: Auth = Depends(require_csrf), db: Session = Depends(get_db)) -> dict[str, bool]:
    auth_service.logout(db, request, response, auth)
    return {"ok": True}


@router.post("/change-password")
def change_password(request: Request, body: ChangePasswordBody, auth: Auth = Depends(require_csrf), db: Session = Depends(get_db)) -> dict[str, bool]:
    auth_service.change_password(db, request, auth, body.current_password, body.new_password)
    return {"ok": True}


@router.post("/forgot-password", dependencies=[Depends(password_reset_limiter.dependency())])
def forgot_password(request: Request, body: ForgotBody, db: Session = Depends(get_db)) -> dict[str, str]:
    """Always answers identically so e-mail addresses cannot be enumerated."""
    created = auth_service.create_reset_token(db, body.email)
    if created:
        user, token = created
        link = f"{get_env().FRONTEND_URL}/admin/reset-password?token={quote(token, safe='')}"
        if email_configured():
            send_email(user.email, "Reset your Pet Life Care password", f"Use this link within 30 minutes:\n{link}")
        else:
            log.warning("[password reset] E-mail is not configured. Operator can deliver this link manually: %s", link)
        audit(request, "auth.reset_requested", "User", user.id, {}, {"id": user.id, "email": user.email})
    return {"message": "If that account exists, a reset link has been sent."}


@router.post("/reset-password", dependencies=[Depends(password_reset_limiter.dependency())])
def reset_password(body: ResetBody, db: Session = Depends(get_db)) -> dict[str, bool]:
    auth_service.consume_reset_token(db, body.token, body.new_password)
    return {"ok": True}
