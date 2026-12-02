"""Slot engine: pure functions, no I/O."""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Optional

from ..utils.time import add_days, iso, local_date_string, zoned_to_utc


@dataclass
class DayHours:
    opens_at: str
    closes_at: str
    is_closed: bool = False
    break_start: Optional[str] = None
    break_end: Optional[str] = None


@dataclass
class Interval:
    starts_at: datetime
    ends_at: datetime


@dataclass
class SlotInput:
    date: str                       # clinic-local YYYY-MM-DD
    hours: Optional[DayHours]       # hours for that weekday
    is_holiday: bool
    duration_minutes: int
    interval_minutes: int
    timezone: str
    now: datetime
    min_notice_minutes: int
    max_advance_days: int
    busy: list[Interval] = field(default_factory=list)  # active (PENDING/CONFIRMED) appointments
    daily_booking_limit: Optional[int] = None


def _hm(s: str) -> int:
    h, m = s.split(":")
    return int(h) * 60 + int(m)


def overlaps(a: Interval, b: Interval) -> bool:
    return a.starts_at < b.ends_at and b.starts_at < a.ends_at


def _pad(n: int) -> str:
    return f"{n // 60:02d}:{n % 60:02d}"


def generate_slots(i: SlotInput) -> list[dict[str, str]]:
    """Bookable slots for one local date."""
    if i.hours is None or i.hours.is_closed or i.is_holiday:
        return []
    if i.duration_minutes <= 0 or i.interval_minutes <= 0:
        return []
    today = local_date_string(i.now, i.timezone)
    if i.date < today or i.date > add_days(today, i.max_advance_days):
        return []
    if i.daily_booking_limit is not None:
        count = sum(1 for b in i.busy if local_date_string(b.starts_at, i.timezone) == i.date)
        if count >= i.daily_booking_limit:
            return []
    open_, close = _hm(i.hours.opens_at), _hm(i.hours.closes_at)
    if close <= open_:
        return []
    bs = _hm(i.hours.break_start) if i.hours.break_start else None
    be = _hm(i.hours.break_end) if i.hours.break_end else None
    earliest = i.now + timedelta(minutes=i.min_notice_minutes)
    out: list[dict[str, str]] = []
    t = open_
    while t + i.duration_minutes <= close:
        end = t + i.duration_minutes
        step = t
        t += i.interval_minutes
        if bs is not None and be is not None and step < be and bs < end:
            continue
        starts_at = zoned_to_utc(i.date, _pad(step), i.timezone)
        ends_at = starts_at + timedelta(minutes=i.duration_minutes)
        if starts_at < earliest:
            continue
        cand = Interval(starts_at, ends_at)
        if any(overlaps(cand, b) for b in i.busy):
            continue
        out.append({"startsAt": iso(starts_at), "endsAt": iso(ends_at)})
    return out


def is_slot_available(i: SlotInput, starts_at: datetime) -> bool:
    """True when the exact interval is one of the offered slots (guards against forged times)."""
    wanted = iso(starts_at)
    return any(s["startsAt"] == wanted for s in generate_slots(i))
