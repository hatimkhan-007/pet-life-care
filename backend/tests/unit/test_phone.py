import pytest

from app.utils.phone import mask_phone, normalize_phone, whatsapp_link


@pytest.mark.parametrize("raw,expected", [
    ("0321 1234567", "923211234567"),        # local Pakistani format
    ("+92 321-1234567", "923211234567"),     # +92 format
    ("0092 321 1234567", "923211234567"),    # 0092 prefix
    ("abc123", None),                        # letters
    ("0123", None),                          # too short
    ("+1234567890123456", None),             # too long
    ("<script>", None),                      # script injection
])
def test_normalize_phone(raw, expected):
    assert normalize_phone(raw) == expected


def test_whatsapp_link_encodes_text():
    assert whatsapp_link("923211234567", "Hi there & you") == "https://wa.me/923211234567?text=Hi%20there%20%26%20you"
    assert whatsapp_link("923211234567") == "https://wa.me/923211234567"


def test_mask_phone():
    assert mask_phone("923211234567") == "**********67"
    assert mask_phone("1234") == "****"
