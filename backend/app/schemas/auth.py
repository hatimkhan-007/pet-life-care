from __future__ import annotations

from typing import Annotated

from pydantic import AfterValidator, Field

from .common import ApiModel, Email

# Policy: 12+ chars, upper, lower, digit; not trivially common.
_COMMON = {"password1234", "123456789012", "qwertyuiop12", "administrator"}


def _strong(p: str) -> str:
    if len(p) < 12:
        raise ValueError("At least 12 characters")
    if len(p) > 128:
        raise ValueError("At most 128 characters")
    if not (any(c.islower() for c in p) and any(c.isupper() for c in p) and any(c.isdigit() for c in p)):
        raise ValueError("Use upper-case, lower-case and a number")
    if p.lower() in _COMMON:
        raise ValueError("Too common")
    return p


StrongPassword = Annotated[str, AfterValidator(_strong)]


def password_problems(p: str) -> list[str]:
    """Human-readable reasons a password is rejected (empty list = OK). Used by scripts."""
    try:
        _strong(p)
        return []
    except ValueError as exc:
        return [str(exc)]


class LoginBody(ApiModel):
    email: Email
    password: str = Field(min_length=1, max_length=128)


class ChangePasswordBody(ApiModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: StrongPassword


class ForgotBody(ApiModel):
    email: Email


class ResetBody(ApiModel):
    token: str = Field(min_length=20, max_length=200)
    new_password: StrongPassword
