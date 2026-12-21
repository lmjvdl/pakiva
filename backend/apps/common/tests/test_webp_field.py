from io import BytesIO

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from apps.brands.models import Brand


def _upload(fmt: str, name: str) -> SimpleUploadedFile:
    buffer = BytesIO()
    Image.new("RGB", (20, 20), "white").save(buffer, format=fmt)
    return SimpleUploadedFile(name, buffer.getvalue())


@pytest.mark.django_db
@pytest.mark.parametrize(("fmt", "name"), [("PNG", "logo.png"), ("JPEG", "logo.jpg"), ("WEBP", "logo.webp")])
def test_uploaded_image_is_stored_as_webp(fmt, name, settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    brand = Brand.objects.create(name="B", slug="b", icon=_upload(fmt, name))
    assert brand.icon.name.endswith(".webp")
    with Image.open(brand.icon.path) as stored:
        assert stored.format == "WEBP"


def test_capped_conversion_shrinks_and_reencodes_even_webp() -> None:
    from apps.common.fields import convert_to_webp

    buffer = BytesIO()
    Image.new("RGB", (400, 200), "white").save(buffer, format="WEBP", quality=100)
    big = SimpleUploadedFile("big.webp", buffer.getvalue())
    converted = convert_to_webp(big, quality=70, max_side=100)
    assert converted is not None
    with Image.open(converted) as stored:
        assert stored.size == (100, 50)
    assert convert_to_webp(big) is None
