"""Detect the real image type from magic bytes. SVG and everything else is refused (scriptable)."""
from __future__ import annotations

from typing import Optional, TypedDict


class ImageKind(TypedDict):
    mime: str
    ext: str


ALLOWED_EXT = {"jpg", "jpeg", "png", "webp"}


def sniff_image(buf: bytes) -> Optional[ImageKind]:
    if len(buf) < 12:
        return None
    if buf[:3] == b"\xff\xd8\xff":
        return {"mime": "image/jpeg", "ext": "jpg"}
    if buf[:8] == b"\x89PNG\r\n\x1a\n":
        return {"mime": "image/png", "ext": "png"}
    if buf[:4] == b"RIFF" and buf[8:12] == b"WEBP":
        return {"mime": "image/webp", "ext": "webp"}
    return None
