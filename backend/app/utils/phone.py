"""Phone helpers (Pakistan-aware, WhatsApp wa.me style)."""
from __future__ import annotations

import re
from typing import Optional
from urllib.parse import quote

_PHONE_RE = re.compile(r"^[+\d][\d\s\-().]*$")


def normalize_phone(value: str, default_country_code: str = "92") -> Optional[str]:
    """Digits-only international format: "0321 1234567" -> "923211234567". None when it cannot be valid."""
    if not isinstance(value, str):
        return None
    s = value.strip()
    if not _PHONE_RE.match(s):
        return None
    had_plus = s.startswith("+")
    d = re.sub(r"\D", "", s)
    if not had_plus and d.startswith("00"):
        d = d[2:]
    elif not had_plus and d.startswith("0"):
        d = default_country_code + d[1:]
    if len(d) < 8 or len(d) > 15:
        return None
    if d.startswith("0"):
        return None
    return d


def whatsapp_link(phone_digits: str, text: Optional[str] = None) -> str:
    base = f"https://wa.me/{phone_digits}"
    return f"{base}?text={quote(text, safe='')}" if text else base


def mask_phone(digits: str) -> str:
    """Mask all but the last 2 digits for logs and public confirmations."""
    return "****" if len(digits) <= 4 else "*" * (len(digits) - 2) + digits[-2:]
