from django.conf import settings
from django.core.files.storage import FileSystemStorage


def private_storage() -> FileSystemStorage:
    """Storage outside MEDIA_ROOT: files are only reachable through authenticated views."""
    return FileSystemStorage(location=settings.PRIVATE_MEDIA_ROOT)
