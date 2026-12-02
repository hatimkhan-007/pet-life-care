"""Records an in-app notification and, only when credentials exist, attempts e-mail / WhatsApp API delivery."""
from __future__ import annotations

from typing import Optional

from sqlalchemy.orm import Session

from ..integrations.email import email_configured, send_email
from ..integrations.whatsapp import send_whatsapp, whatsapp_api_configured
from ..models import Notification
from ..utils.time import utcnow


def notify_staff(db: Session, type_: str, body: str, appointment_id: Optional[str] = None) -> None:
    db.add(Notification(channel="IN_APP", type=type_, body=body, status="SENT", appointment_id=appointment_id, sent_at=utcnow()))
    db.commit()


def notify_customer_email(
    db: Session, to: Optional[str], subject: str, body: str, type_: str, appointment_id: Optional[str] = None
) -> None:
    if not to:
        return
    if not email_configured():
        db.add(Notification(channel="EMAIL", type=type_, recipient=to, subject=subject, body=body, status="SKIPPED",
                            error="Email not configured", appointment_id=appointment_id))
        db.commit()
        return
    r = send_email(to, subject, body)
    ok = bool(r["ok"])
    db.add(Notification(channel="EMAIL", type=type_, recipient=to, subject=subject, body=body,
                        status="SENT" if ok else "FAILED", error=r["error"], appointment_id=appointment_id,
                        sent_at=utcnow() if ok else None))
    db.commit()


def notify_customer_whatsapp(
    db: Session, phone_digits: str, body: str, type_: str, appointment_id: Optional[str] = None
) -> dict:
    if not whatsapp_api_configured():
        return {"sent": False, "reason": "WhatsApp Business API not configured"}
    r = send_whatsapp(phone_digits, body)
    ok = bool(r["ok"])
    db.add(Notification(channel="WHATSAPP", type=type_, recipient=phone_digits, body=body,
                        status="SENT" if ok else "FAILED", error=r["error"], appointment_id=appointment_id,
                        sent_at=utcnow() if ok else None))
    db.commit()
    return {"sent": ok, "reason": r["error"]}
