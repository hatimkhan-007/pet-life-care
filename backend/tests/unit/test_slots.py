from dataclasses import replace
from datetime import datetime, timezone

from app.domain.slots import DayHours, Interval, SlotInput, generate_slots, is_slot_available
from app.utils.time import zoned_to_utc

TZ = "Asia/Karachi"


def dt(s: str) -> datetime:
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


def base(**over) -> SlotInput:
    i = SlotInput(
        date="2026-12-10", hours=DayHours("14:00", "22:00", False), is_holiday=False, duration_minutes=30,
        interval_minutes=30, timezone=TZ, now=dt("2026-12-01T00:00:00Z"), min_notice_minutes=60, max_advance_days=60, busy=[],
    )
    return replace(i, **over)


def busy_at(start: str, end: str) -> Interval:
    return Interval(zoned_to_utc("2026-12-10", start, TZ), zoned_to_utc("2026-12-10", end, TZ))


def test_creates_16_half_hour_slots():
    s = generate_slots(base())
    assert len(s) == 16
    assert s[0]["startsAt"] == "2026-12-10T09:00:00.000Z"
    assert s[15]["endsAt"] == "2026-12-10T17:00:00.000Z"


def test_nothing_on_closed_day_or_holiday():
    assert generate_slots(base(hours=DayHours("14:00", "22:00", True))) == []
    assert generate_slots(base(is_holiday=True)) == []
    assert generate_slots(base(hours=None)) == []


def test_skips_slots_overlapping_a_booking():
    s = generate_slots(base(busy=[busy_at("14:30", "15:00")]))
    assert len(s) == 15
    assert not any(x["startsAt"] == "2026-12-10T09:30:00.000Z" for x in s)


def test_longer_services_block_more_slots():
    s = generate_slots(base(duration_minutes=60, busy=[busy_at("15:00", "15:30")]))
    starts = [x["startsAt"] for x in s]
    assert "2026-12-10T09:30:00.000Z" not in starts  # 14:30-15:30 overlaps
    assert "2026-12-10T10:00:00.000Z" not in starts  # 15:00-16:00 overlaps
    assert "2026-12-10T10:30:00.000Z" in starts


def test_last_slot_ends_by_closing_time():
    s = generate_slots(base(duration_minutes=60))
    assert s[-1]["endsAt"] == "2026-12-10T17:00:00.000Z"


def test_honours_break_window():
    s = generate_slots(base(hours=DayHours("14:00", "22:00", False, "18:00", "19:00")))
    assert len(s) == 14


def test_enforces_minimum_notice():
    s = generate_slots(base(now=dt("2026-12-10T08:30:00Z"), min_notice_minutes=60))  # 13:30 local
    assert s[0]["startsAt"] == "2026-12-10T09:30:00.000Z"  # 14:30 local


def test_rejects_past_dates_and_dates_beyond_advance_window():
    assert generate_slots(base(date="2026-11-30")) == []
    assert generate_slots(base(date="2027-03-01")) == []


def test_respects_daily_booking_limit():
    busy = [busy_at("14:00", "14:30"), busy_at("15:00", "15:30")]
    assert generate_slots(base(busy=busy, daily_booking_limit=2)) == []
    assert len(generate_slots(base(busy=busy, daily_booking_limit=3))) > 0


def test_is_slot_available_rejects_forged_times():
    assert is_slot_available(base(), dt("2026-12-10T09:00:00Z")) is True
    assert is_slot_available(base(), dt("2026-12-10T09:07:00Z")) is False
    assert is_slot_available(base(), dt("2026-12-10T03:00:00Z")) is False
