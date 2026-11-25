from pathlib import PurePath

from django.conf import settings
from django.core.files.uploadedfile import UploadedFile

from apps.common import messages
from apps.common.exceptions import DomainError

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".pdf"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp", "application/pdf"}


_MAGIC = {
    ".jpg": (b"\xff\xd8\xff",), ".jpeg": (b"\xff\xd8\xff",), ".png": (b"\x89PNG\r\n\x1a\n",), ".pdf": (b"%PDF-",),
}


def _matches_signature(file: UploadedFile, extension: str) -> bool:
    """Check the real file header, not only the client-declared name/type."""
    head = file.read(16)
    file.seek(0)
    if extension == ".webp":
        return head[:4] == b"RIFF" and head[8:12] == b"WEBP"
    return any(head.startswith(signature) for signature in _MAGIC[extension])


def validate_attachments(files: list[UploadedFile]) -> None:
    """Enforce count, extension, declared type and size limits."""
    if len(files) > settings.TICKET_MAX_ATTACHMENTS:
        raise DomainError(messages.TICKET_TOO_MANY_FILES)
    limit = settings.TICKET_ATTACHMENT_MAX_MB * 1024 * 1024
    for file in files:
        extension = PurePath(file.name or "").suffix.lower()
        if extension not in ALLOWED_EXTENSIONS or file.content_type not in ALLOWED_CONTENT_TYPES or file.size > limit:
            raise DomainError(messages.TICKET_BAD_ATTACHMENT)
        if not _matches_signature(file, extension):
            raise DomainError(messages.TICKET_BAD_ATTACHMENT)
