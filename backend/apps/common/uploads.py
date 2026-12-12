from pathlib import PurePath

from django.core.files.uploadedfile import UploadedFile

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_IMAGE_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
_SIGNATURES = {".jpg": (b"\xff\xd8\xff",), ".jpeg": (b"\xff\xd8\xff",), ".png": (b"\x89PNG\r\n\x1a\n",)}


def has_image_signature(file: UploadedFile, extension: str) -> bool:
    """Check the real file header, not only the client-declared name/type."""
    head = file.read(16)
    file.seek(0)
    if extension == ".webp":
        return head[:4] == b"RIFF" and head[8:12] == b"WEBP"
    return any(head.startswith(signature) for signature in _SIGNATURES[extension])


def is_valid_image_upload(file: UploadedFile, max_bytes: int) -> bool:
    """Extension, declared type, size and real header all agree that this is a JPG/PNG/WebP within the size limit."""
    extension = PurePath(file.name or "").suffix.lower()
    if extension not in ALLOWED_IMAGE_EXTENSIONS or file.content_type not in ALLOWED_IMAGE_CONTENT_TYPES or file.size > max_bytes:
        return False
    return has_image_signature(file, extension)
