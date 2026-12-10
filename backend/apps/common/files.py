import mimetypes
from pathlib import PurePath

from django.db.models.fields.files import FieldFile
from django.http import FileResponse


def private_file_response(file: FieldFile, original_name: str) -> FileResponse:
    """Serve a privately stored upload inline with headers that stop the browser from running it."""
    content_type = mimetypes.guess_type(PurePath(file.name).name)[0] or "application/octet-stream"
    response = FileResponse(file.open("rb"), content_type=content_type)
    safe_name = original_name.replace('"', "").replace("\r", "").replace("\n", "")
    response["Content-Disposition"] = f"inline; filename*=UTF-8''{safe_name}"
    response["X-Content-Type-Options"] = "nosniff"
    response["Content-Security-Policy"] = "sandbox; default-src 'none'"
    response["Cache-Control"] = "private, no-store"
    return response
