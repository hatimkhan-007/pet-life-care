from app.utils.image_sniff import sniff_image

JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 16
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 16
WEBP = b"RIFF\x00\x00\x00\x00WEBP" + b"\x00" * 8


def test_detects_real_types():
    assert sniff_image(JPEG) == {"mime": "image/jpeg", "ext": "jpg"}
    assert sniff_image(PNG) == {"mime": "image/png", "ext": "png"}
    assert sniff_image(WEBP) == {"mime": "image/webp", "ext": "webp"}


def test_refuses_svg_and_junk():
    assert sniff_image(b"<svg xmlns='http://www.w3.org/2000/svg'><script/></svg>") is None
    assert sniff_image(b"short") is None
    assert sniff_image(b"GIF89a" + b"\x00" * 20) is None
