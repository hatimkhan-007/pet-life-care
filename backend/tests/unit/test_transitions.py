import re

from app.utils.crypto import REFERENCE_RE, generate_reference, safe_equal, sha256
from app.domain.transitions import TRANSITIONS, can_transition, is_active


def test_allows_legal_moves():
    assert can_transition("PENDING", "CONFIRMED")
    assert can_transition("CONFIRMED", "COMPLETED")
    assert can_transition("CONFIRMED", "NO_SHOW")


def test_blocks_illegal_moves():
    assert not can_transition("PENDING", "COMPLETED")
    assert not can_transition("COMPLETED", "CANCELLED")
    assert not can_transition("CANCELLED", "CONFIRMED")


def test_terminal_states_have_no_exits():
    for s in ("COMPLETED", "CANCELLED", "REJECTED", "NO_SHOW"):
        assert TRANSITIONS[s] == ()


def test_only_pending_and_confirmed_hold_a_slot():
    assert is_active("PENDING") and is_active("CONFIRMED")
    assert not is_active("REJECTED")


def test_references_match_pattern_and_are_unique():
    refs = {generate_reference() for _ in range(500)}
    assert len(refs) == 500
    assert all(REFERENCE_RE.match(r) for r in refs)
    assert re.match(r"^PLC-", next(iter(refs)))


def test_safe_equal_and_sha256():
    assert safe_equal("a", "a")
    assert not safe_equal("a", "ab")
    assert len(sha256("x")) == 64
