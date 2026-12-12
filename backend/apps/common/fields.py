from io import BytesIO
from pathlib import PurePath

from django.core.files.base import ContentFile
from django.db import models
from PIL import Image, ImageOps

WEBP_QUALITY = 92


def convert_to_webp(file, *, quality: int = WEBP_QUALITY, max_side: int | None = None) -> ContentFile | None:
    """Return a WebP copy of an uploaded image, or None when it should be kept as is.

    With `max_side` the longest edge is shrunk to that size and WebP uploads are re-encoded too, so a field can
    cap storage size (an animated upload is flattened to its first frame); without it, already-WebP and animated
    images are left untouched.
    """
    file.seek(0)
    with Image.open(file) as image:
        if max_side is None and (image.format == "WEBP" or getattr(image, "is_animated", False)):
            file.seek(0)
            return None
        image = ImageOps.exif_transpose(image)
        if max_side is not None:
            image.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
        has_alpha = image.mode in ("RGBA", "LA", "P")
        image = image.convert("RGBA" if has_alpha else "RGB")
        buffer = BytesIO()
        if has_alpha:
            # Logos and icons: keep transparent artwork pixel-perfect.
            image.save(buffer, format="WEBP", lossless=True, method=6)
        else:
            image.save(buffer, format="WEBP", quality=quality, method=6)
    name = f"{PurePath(file.name or 'image').stem}.webp"
    return ContentFile(buffer.getvalue(), name=name)


class WebPImageField(models.ImageField):
    """ImageField that stores every newly uploaded raster image as WebP.

    `max_side` and `quality` turn it into a size-capped field (used for user uploads): the longest edge is
    shrunk and the WebP quality lowered to a level that is visually lossless on screen but far smaller on disk.
    """

    def __init__(self, *args, max_side: int | None = None, quality: int = WEBP_QUALITY, **kwargs) -> None:
        self.max_side = max_side
        self.quality = quality
        super().__init__(*args, **kwargs)

    def deconstruct(self):
        name, path, args, kwargs = super().deconstruct()
        if self.max_side is not None:
            kwargs["max_side"] = self.max_side
        if self.quality != WEBP_QUALITY:
            kwargs["quality"] = self.quality
        return name, path, args, kwargs

    def pre_save(self, model_instance, add):
        file = getattr(model_instance, self.attname)
        if file and not file._committed:
            converted = convert_to_webp(file.file, quality=self.quality, max_side=self.max_side)
            if converted is not None:
                file.file = converted
                file.name = converted.name
        return super().pre_save(model_instance, add)
