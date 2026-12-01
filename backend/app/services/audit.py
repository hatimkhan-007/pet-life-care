"""Append-only audit trail. Never raises into the request path; metadata is scrubbed of secrets."""
from __future__ import annotations

import logging
import re
from typing import Any, Optional

from fastapi import Request

from ..db import new_session
from ..models import AuditLog
from ..security import client_ip

log = logging.getLogger("plc.audit")
_SENSITIVE = re.compile(r"pass|token|secret|hash", re.I)


def scrub(v: Any) -> Any:
    if isinstance(v, (list, tuple)):
        return [scrub(x) for x in v]
    if isinstance(v, dict):
        return {k: ("[redacted]" if _SENSITIVE.search(str(k)) else scrub(x)) for k, x in v.items()}
    return v


def audit(
    request: Optional[Request],
    action: str,
    entity_type: str,
    entity_id: Optional[str] = None,
    metadata: Optional[dict[str, Any]] = None,
    actor: Optional[dict[str, Optional[str]]] = None,
    auth: Any = None,
) -> None:
    """Write one audit row in its own transaction. `auth` is the request's Auth (if any); `actor` overrides it."""
    db = new_session()
    try:
        actor = actor or {}
        db.add(AuditLog(
            actor_id=actor.get("id") or (auth.user_id if auth else None),
            actor_email=actor.get("email") or (auth.email if auth else None),
            action=action, entity_type=entity_type, entity_id=str(entity_id) if entity_id else None,
            metadata_=scrub(jsonable_meta(metadata or {})),
            ip=client_ip(request) if request else None,
            user_agent=(request.headers.get("user-agent") or "")[:250] or None if request else None,
        ))
        db.commit()
    except Exception as exc:  # noqa: BLE001 - auditing must never break the request
        db.rollback()
        log.error("audit write failed: %s", exc)
    finally:
        db.close()


def jsonable_meta(meta: dict[str, Any]) -> dict[str, Any]:
    from ..utils.serialize import jsonable
    return jsonable(meta)
