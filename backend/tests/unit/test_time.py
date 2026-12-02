from datetime import datetime, timezone

from app.utils.time import add_days, day_of_week, format_local, iso, is_valid_date_string, local_date_string, zoned_to_utc

KARACHI = "Asia/Karachi"  # UTC+5, no DST


def test_converts_local_wall_time_to_utc():
    assert iso(zoned_to_utc("2026-12-10", "14:00", KARACHI)) == "2026-12-10T09:00:00.000Z"


def test_handles_a_dst_zone():
    assert iso(zoned_to_utc("2026-07-01", "12:00", "America/New_York")) == "2026-07-01T16:00:00.000Z"


def test_local_date_rolls_over_after_1900z():
    assert local_date_string(datetime(2026, 12, 10, 20, 0, tzinfo=timezone.utc), KARACHI) == "2026-12-11"


def test_day_of_week():
    assert day_of_week("2026-11-29") == 0  # Sunday


def test_add_days_crosses_month():
    assert add_days("2026-12-30", 3) == "2027-01-02"


def test_validates_dates():
    assert is_valid_date_string("2026-02-30") is False
    assert is_valid_date_string("2026-02-28") is True
    assert is_valid_date_string("2026-2-28") is False


def test_format_local():
    assert format_local(zoned_to_utc("2026-12-10", "14:00", KARACHI), KARACHI) == {"date": "Thu 10 Dec 2026", "time": "2:00 PM"}
