from pathlib import PurePath

from django.conf import settings
from django.core.files.uploadedfile import UploadedFile

from apps.common.exceptions import DomainError
from apps.returns import messages

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
_SIGNATURES = {".jpg": (b"\xff\xd8\xff",), ".jpeg": (b"\xff\xd8\xff",), ".png": (b"\x89PNG\r\n\x1a\n",)}


def _has_image_signature(file: UploadedFile, extension: str) -> bool:
    """Check the real file header, not only the client-declared name/type."""
    head = file.read(16)
    file.seek(0)
    if extension == ".webp":
        return head[:4] == b"RIFF" and head[8:12] == b"WEBP"
    return any(head.startswith(signature) for signature in _SIGNATURES[extension])


def validate_photos(files: list[UploadedFile]) -> None:
    """Enforce count, extension, declared type, size and real image header."""
    if len(files) > settings.RETURN_MAX_PHOTOS:
        raise DomainError(messages.PHOTO_TOO_MANY)
    limit = settings.RETURN_PHOTO_MAX_MB * 1024 * 1024
    for file in files:
        extension = PurePath(file.name or "").suffix.lower()
        if extension not in ALLOWED_EXTENSIONS or file.content_type not in ALLOWED_CONTENT_TYPES or file.size > limit:
            raise DomainError(messages.PHOTO_INVALID)
        if not _has_image_signature(file, extension):
            raise DomainError(messages.PHOTO_INVALID)
