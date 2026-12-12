from django.conf import settings
from django.core.files.uploadedfile import UploadedFile

from apps.common.exceptions import DomainError
from apps.common.uploads import is_valid_image_upload
from apps.returns import messages


def validate_photos(files: list[UploadedFile]) -> None:
    """Enforce count, extension, declared type, size and real image header."""
    if len(files) > settings.RETURN_MAX_PHOTOS:
        raise DomainError(messages.PHOTO_TOO_MANY)
    limit = settings.RETURN_PHOTO_MAX_MB * 1024 * 1024
    if not all(is_valid_image_upload(file, limit) for file in files):
        raise DomainError(messages.PHOTO_INVALID)
