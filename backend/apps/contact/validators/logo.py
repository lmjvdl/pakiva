import re
from pathlib import PurePath

from django.core.exceptions import ValidationError
from PIL import Image, UnidentifiedImageError

ALLOWED_EXTENSIONS = {".svg", ".png", ".webp", ".jpg", ".jpeg"}
MAX_LOGO_BYTES = 300 * 1024
# SVG is served as an image, but anything executable or remote is still refused.
UNSAFE_SVG = re.compile(rb"<\s*script|<\s*foreignObject|\son\w+\s*=|javascript:|(?:xlink:)?href\s*=\s*[\"']\s*(?!data:image/|#)", re.IGNORECASE)


def validate_logo(file) -> None:
    """Accept small SVG/PNG/WebP/JPEG logos; reject scripted or remote-referencing SVG and fake rasters."""
    extension = PurePath(file.name or "").suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise ValidationError("فرمت لوگو باید SVG، PNG، WebP یا JPG باشد.")
    if file.size > MAX_LOGO_BYTES:
        raise ValidationError("حجم لوگو نباید بیشتر از ۳۰۰ کیلوبایت باشد.")
    file.seek(0)
    content = file.read()
    file.seek(0)
    if extension == ".svg":
        if b"<svg" not in content.lower() or UNSAFE_SVG.search(content):
            raise ValidationError("فایل SVG معتبر یا امن نیست.")
        return
    try:
        with Image.open(file) as image:
            image.verify()
    except (UnidentifiedImageError, OSError) as error:
        raise ValidationError("فایل تصویر معتبر نیست.") from error
    finally:
        file.seek(0)
