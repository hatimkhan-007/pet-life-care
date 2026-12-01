"""Turns pydantic errors into the API's 422 VALIDATION_ERROR format and parses query strings."""
from __future__ import annotations

from typing import Any, Callable, Iterable, Type, TypeVar

from fastapi import Request
from pydantic import BaseModel, ValidationError

from .utils.errors import AppError

M = TypeVar("M", bound=BaseModel)


def format_errors(errors: Iterable[dict[str, Any]]) -> list[dict[str, str]]:
    out = []
    for e in errors:
        loc = [str(p) for p in e.get("loc", ())]
        if loc and loc[0] in ("body", "query", "path"):
            loc = loc[1:]
        msg = str(e.get("msg", "Invalid value"))
        if msg.startswith("Value error, "):
            msg = msg[len("Value error, "):]
        out.append({"field": ".".join(loc), "message": msg})
    return out


def validation_app_error(exc: ValidationError) -> AppError:
    return AppError(422, "VALIDATION_ERROR", "Please check the highlighted fields", format_errors(exc.errors()))


def parse_query(model: Type[M]) -> Callable[[Request], M]:
    """Dependency: validate request.query_params with a pydantic model (fields use camelCase aliases)."""
    def dep(request: Request) -> M:
        try:
            return model.model_validate(dict(request.query_params))
        except ValidationError as exc:
            raise validation_app_error(exc) from None
    return dep
