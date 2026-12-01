"""WhatsApp Business Cloud API (optional). Click-to-Chat links never need these credentials."""
from __future__ import annotations

from typing import Optional
from urllib.parse import quote

import httpx

from ..config import get_env


def whatsapp_api_configured() -> bool:
    e = get_env()
    return bool(e.WHATSAPP_ACCESS_TOKEN and e.WHATSAPP_PHONE_NUMBER_ID)


def send_whatsapp(to_digits: str, body: str) -> dict[str, Optional[object]]:
    e = get_env()
    if not whatsapp_api_configured():
        return {"ok": False, "error": "WhatsApp Business API not configured"}
    try:
        r = httpx.post(
            f"https://graph.facebook.com/v20.0/{quote(e.WHATSAPP_PHONE_NUMBER_ID or '', safe='')}/messages",
            headers={"Authorization": f"Bearer {e.WHATSAPP_ACCESS_TOKEN}"},
            json={"messaging_product": "whatsapp", "to": to_digits, "type": "text", "text": {"body": body}},
            timeout=10,
        )
        if r.status_code >= 400:
            return {"ok": False, "error": f"WhatsApp API responded {r.status_code}"}
        return {"ok": True, "error": None}
    except Exception as exc:  # noqa: BLE001
        return {"ok": False, "error": str(exc)[:200]}
