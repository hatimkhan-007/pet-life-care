"""Image uploads: validates extension, declared MIME, size and actual bytes; stores under a generated name."""
from __future__ import annotations

import os
import re
import uuid
from pathlib import Path
from typing import Optional

from sqlalchemy.orm import Session

from ..models import MediaAsset
from ..utils.errors import bad_request
from ..utils.image_sniff import ALLOWED_EXT, sniff_image

ALLOWED_MIME = {"image/jpeg", "image/png", "image/webp"}


def save_image(
    db: Session, *, data: bytes, original_name: str, content_type: str, upload_dir: str, max_bytes: int,
    uploaded_by_id: Optional[str] = None, alt_text: Optional[str] = None,
) -> MediaAsset:
    ext = Path(original_name).suffix.lstrip(".").lower()
    if ext not in ALLOWED_EXT:
        raise bad_request("Only JPG, PNG or WebP images are allowed")
    if len(data) > max_bytes:
        raise bad_request("Image is too large")
    kind = sniff_image(data)
    if not kind:
        raise bad_request("File content is not a valid JPG, PNG or WebP image")
    if content_type not in ALLOWED_MIME or content_type != kind["mime"]:
        raise bad_request("File type does not match its content")
    filename = f"{uuid.uuid4()}.{kind['ext']}"
    root = Path(upload_dir).resolve()
    root.mkdir(parents=True, exist_ok=True)
    target = root / filename
    if target.parent != root:
        raise bad_request("Invalid path")
    with open(target, "xb") as fh:
        fh.write(data)
    os.chmod(target, 0o644)
    safe_original = re.sub(r"[^\w.\- ]", "_", Path(original_name).name)[:120]
    asset = MediaAsset(filename=filename, original_name=safe_original, mime_type=kind["mime"], size_bytes=len(data),
                       uploaded_by_id=uploaded_by_id, alt_text=alt_text[:200] if alt_text else None)
    db.add(asset)
    db.commit()
    return asset


def public_media_url(filename: str) -> str:
    return f"/uploads/{filename}"
