"""Token, hash and booking-reference helpers."""
from __future__ import annotations

import base64
import hashlib
import hmac
import os
import re

REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # no 0/O/1/I
REFERENCE_RE = re.compile(r"^PLC-[A-HJ-NP-Z2-9]{6}$")


def random_token(nbytes: int = 32) -> str:
    return base64.urlsafe_b64encode(os.urandom(nbytes)).rstrip(b"=").decode("ascii")


def sha256(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def safe_equal(a: str, b: str) -> bool:
    return hmac.compare_digest(a.encode("utf-8"), b.encode("utf-8"))


def generate_reference() -> str:
    """Human-friendly booking reference, e.g. PLC-7K3M9Q."""
    return "PLC-" + "".join(REF_ALPHABET[b % len(REF_ALPHABET)] for b in os.urandom(6))
