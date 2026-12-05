from io import BytesIO
from pathlib import PurePath

from django.core.files.base import ContentFile
from django.db import models
from PIL import Image, ImageOps

WEBP_QUALITY = 92


def convert_to_webp(file) -> ContentFile | None:
    """Return a WebP copy of an uploaded image, or None when it should be kept as is (already WebP, animated)."""
    file.seek(0)
    with Image.open(file) as image:
        if image.format == "WEBP" or getattr(image, "is_animated", False):
            file.seek(0)
            return None
        image = ImageOps.exif_transpose(image)
        has_alpha = image.mode in ("RGBA", "LA", "P")
        image = image.convert("RGBA" if has_alpha else "RGB")
        buffer = BytesIO()
        if has_alpha:
            # Logos and icons: keep transparent artwork pixel-perfect.
            image.save(buffer, format="WEBP", lossless=True, method=6)
        else:
            image.save(buffer, format="WEBP", quality=WEBP_QUALITY, method=6)
    name = f"{PurePath(file.name or 'image').stem}.webp"
    return ContentFile(buffer.getvalue(), name=name)


class WebPImageField(models.ImageField):
    """ImageField that stores every newly uploaded raster image as WebP."""

    def pre_save(self, model_instance, add):
        file = getattr(model_instance, self.attname)
        if file and not file._committed:
            converted = convert_to_webp(file.file)
            if converted is not None:
                file.file = converted
                file.name = converted.name
        return super().pre_save(model_instance, add)
