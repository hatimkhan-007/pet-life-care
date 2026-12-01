"""Renders {{placeholders}}. Unknown keys are left empty; values are never evaluated."""
from __future__ import annotations

import re
from typing import Mapping, Optional

_PLACEHOLDER = re.compile(r"\{\{\s*([a-zA-Z][a-zA-Z0-9]*)\s*\}\}")


def render_template(body: str, variables: Mapping[str, Optional[str]]) -> str:
    return _PLACEHOLDER.sub(lambda m: variables.get(m.group(1)) or "", body)
