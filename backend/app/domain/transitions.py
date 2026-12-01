"""Appointment status state machine."""
from __future__ import annotations

TRANSITIONS: dict[str, tuple[str, ...]] = {
    "PENDING": ("CONFIRMED", "REJECTED", "CANCELLED"),
    "CONFIRMED": ("COMPLETED", "CANCELLED", "NO_SHOW"),
    "COMPLETED": (),
    "CANCELLED": (),
    "REJECTED": (),
    "NO_SHOW": (),
}
ACTIVE_STATUSES: tuple[str, ...] = ("PENDING", "CONFIRMED")


def can_transition(from_status: str, to_status: str) -> bool:
    return to_status in TRANSITIONS[from_status]


def is_active(status: str) -> bool:
    return status in ACTIVE_STATUSES
