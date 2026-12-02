"""Timezone helpers built on zoneinfo (no extra dependencies)."""
from __future__ import annotations

import re
from datetime import date as _date, datetime, time as _time, timedelta, timezone
from zoneinfo import ZoneInfo

UTC = timezone.utc
_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
_WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


def utcnow() -> datetime:
    return datetime.now(UTC)


def iso(dt: datetime) -> str:
    """JavaScript-style ISO string, e.g. 2026-12-10T09:00:00.000Z (the format the frontend expects)."""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=UTC)
    d = dt.astimezone(UTC)
    return d.strftime("%Y-%m-%dT%H:%M:%S.") + f"{d.microsecond // 1000:03d}Z"


def tz_offset_minutes(instant: datetime, tz: str) -> int:
    off = instant.astimezone(ZoneInfo(tz)).utcoffset()
    return int(off.total_seconds() // 60) if off else 0


def zoned_to_utc(date: str, hhmm: str, tz: str) -> datetime:
    """Convert a clinic-local wall time (YYYY-MM-DD + HH:mm) to an aware UTC datetime."""
    y, m, d = (int(x) for x in date.split("-"))
    hh, mm = (int(x) for x in hhmm.split(":"))
    return datetime(y, m, d, hh, mm, tzinfo=ZoneInfo(tz)).astimezone(UTC)


def local_date_string(instant: datetime, tz: str) -> str:
    return instant.astimezone(ZoneInfo(tz)).strftime("%Y-%m-%d")


def day_of_week(date: str) -> int:
    """Day of week (0 = Sunday) for a YYYY-MM-DD calendar date."""
    y, m, d = (int(x) for x in date.split("-"))
    return (_date(y, m, d).weekday() + 1) % 7


def add_days(date: str, n: int) -> str:
    y, m, d = (int(x) for x in date.split("-"))
    return (_date(y, m, d) + timedelta(days=n)).isoformat()


def is_valid_date_string(s: str) -> bool:
    if not isinstance(s, str) or not _DATE_RE.match(s):
        return False
    try:
        return _date.fromisoformat(s).isoformat() == s
    except ValueError:
        return False


def format_local(instant: datetime, tz: str) -> dict[str, str]:
    l = instant.astimezone(ZoneInfo(tz))
    date = f"{_WEEKDAYS[l.weekday()]} {l.day} {_MONTHS[l.month - 1]} {l.year}"
    h12 = (l.hour % 12) or 12
    time = f"{h12}:{l.minute:02d} {'PM' if l.hour >= 12 else 'AM'}"
    return {"date": date, "time": time}


def valid_timezone(tz: str) -> bool:
    try:
        ZoneInfo(tz)
        return True
    except Exception:
        return False


def midnight_utc(date: str) -> datetime:
    """UTC midnight of a calendar date (used for DATE columns such as holidays)."""
    y, m, d = (int(x) for x in date.split("-"))
    return datetime.combine(_date(y, m, d), _time(0), tzinfo=UTC)
