"""Shared validators (the former zod primitives). API field names are camelCase via aliases."""
from __future__ import annotations

import re
import uuid
from datetime import datetime
from typing import Annotated, Any, Optional

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

from ..utils.phone import normalize_phone
from ..utils.time import is_valid_date_string

_CTL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")
_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
_HHMM = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


class ApiModel(BaseModel):
    """Base for request bodies: camelCase on the wire, snake_case in Python, unknown keys ignored."""
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="ignore")


def _no_ctl(s: str) -> str:
    if _CTL.search(s):
        raise ValueError("Contains invalid characters")
    return s


def text(min_len: int, max_len: int):
    return Annotated[str, StringConstraints(strip_whitespace=True, min_length=min_len, max_length=max_len), AfterValidator(_no_ctl)]


def _empty_to_none(v: Any) -> Any:
    if isinstance(v, str) and v.strip() == "":
        return None
    return v


def opt_text(max_len: int):
    """Optional text; an empty string becomes None."""
    return Annotated[
        Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=max_len), AfterValidator(_no_ctl)]],
        BeforeValidator(_empty_to_none),
    ]


def nullable_text(max_len: int):
    return Annotated[Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=max_len)]], Field(default=None)]


def _uuid(v: str) -> str:
    try:
        return str(uuid.UUID(str(v)))
    except ValueError:
        raise ValueError("Invalid UUID") from None


Uuid = Annotated[str, AfterValidator(_uuid)]


def _phone(v: str) -> str:
    n = normalize_phone(v.strip())
    if not n:
        raise ValueError("Enter a valid phone number, e.g. 0300 1234567 or +92 300 1234567")
    return n


Phone = Annotated[str, AfterValidator(_phone)]


def _email(v: str) -> str:
    v = v.strip().lower()
    if len(v) > 254 or not _EMAIL.match(v):
        raise ValueError("Invalid email address")
    return v


Email = Annotated[str, AfterValidator(_email)]
OptEmail = Annotated[Optional[Email], BeforeValidator(_empty_to_none)]  # "" -> None
OptPhone = Annotated[Optional[Phone], BeforeValidator(_empty_to_none)]


def _date_str(v: str) -> str:
    if not is_valid_date_string(v):
        raise ValueError("Use YYYY-MM-DD")
    return v


DateStr = Annotated[str, AfterValidator(_date_str)]


def _hhmm(v: str) -> str:
    if not _HHMM.match(v):
        raise ValueError("Use HH:mm")
    return v


Hhmm = Annotated[str, AfterValidator(_hhmm)]


def _slug(v: str) -> str:
    v = v.strip().lower()
    if len(v) > 120 or not _SLUG.match(v):
        raise ValueError("Lowercase letters, numbers and hyphens only")
    return v


Slug = Annotated[str, AfterValidator(_slug)]


def _offset_dt(v: datetime) -> datetime:
    if v.tzinfo is None:
        raise ValueError("Invalid datetime (an offset such as Z or +05:00 is required)")
    return v


def _str_only(v: Any) -> Any:
    if not isinstance(v, str):
        raise ValueError("Expected an ISO date-time string")
    return v


OffsetDateTime = Annotated[datetime, BeforeValidator(_str_only), AfterValidator(_offset_dt)]


class Pagination(ApiModel):
    page: int = Field(1, ge=1)
    page_size: int = Field(20, ge=1, le=100)
