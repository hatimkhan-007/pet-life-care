"""Server-side proxy to public OpenStreetMap Nominatim (no API key; identify the app, at most 1 request/second)."""
from __future__ import annotations

import math

import httpx

from ..config import get_env


def geocode(query: str) -> list[dict]:
    r = httpx.get(
        "https://nominatim.openstreetmap.org/search",
        params={"q": query, "format": "jsonv2", "limit": "5"},
        headers={"User-Agent": get_env().GEOCODER_USER_AGENT, "Accept": "application/json"},
        timeout=8,
    )
    if r.status_code >= 400:
        raise RuntimeError(f"Geocoder responded {r.status_code}")
    out = []
    for x in r.json():
        try:
            lat, lon = float(x["lat"]), float(x["lon"])
        except (KeyError, TypeError, ValueError):
            continue
        if math.isfinite(lat) and math.isfinite(lon):
            out.append({"label": x.get("display_name", ""), "latitude": lat, "longitude": lon})
    return out
