"""Optional SMTP e-mail delivery."""
from __future__ import annotations

import smtplib
import ssl
from email.message import EmailMessage
from typing import Optional

from ..config import get_env


def email_configured() -> bool:
    e = get_env()
    return bool(e.EMAIL_HOST and e.EMAIL_USER and e.EMAIL_PASSWORD)


def send_email(to: str, subject: str, text: str) -> dict[str, Optional[object]]:
    """Returns {"ok": bool, "error": str | None}."""
    e = get_env()
    if not email_configured():
        return {"ok": False, "error": "Email not configured"}
    port = e.EMAIL_PORT or 587
    msg = EmailMessage()
    msg["From"] = e.EMAIL_FROM or e.EMAIL_USER
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(text)
    try:
        if port == 465:
            with smtplib.SMTP_SSL(e.EMAIL_HOST, port, timeout=15, context=ssl.create_default_context()) as s:
                s.login(e.EMAIL_USER, e.EMAIL_PASSWORD)
                s.send_message(msg)
        else:
            with smtplib.SMTP(e.EMAIL_HOST, port, timeout=15) as s:
                s.starttls(context=ssl.create_default_context())
                s.login(e.EMAIL_USER, e.EMAIL_PASSWORD)
                s.send_message(msg)
        return {"ok": True, "error": None}
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": str(exc)[:200]}
