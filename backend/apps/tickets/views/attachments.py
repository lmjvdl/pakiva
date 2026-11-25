import mimetypes
from pathlib import PurePath

from django.http import FileResponse, Http404
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.views import APIView

from apps.rbac.permissions import has_permission
from apps.tickets.codenames import TICKET_VIEW
from apps.tickets.models import TicketAttachment


def _file_response(attachment: TicketAttachment) -> FileResponse:
    content_type = mimetypes.guess_type(PurePath(attachment.file.name).name)[0] or "application/octet-stream"
    response = FileResponse(attachment.file.open("rb"), content_type=content_type)
    safe_name = attachment.original_name.replace('"', "").replace("\r", "").replace("\n", "")
    response["Content-Disposition"] = f"inline; filename*=UTF-8''{safe_name}"
    response["X-Content-Type-Options"] = "nosniff"
    response["Content-Security-Policy"] = "sandbox; default-src 'none'"
    response["Cache-Control"] = "private, no-store"
    return response


class CustomerAttachmentView(APIView):
    """Download an attachment from the caller's own ticket (internal-note files are never exposed)."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request, attachment_id: int) -> FileResponse:
        attachment = TicketAttachment.objects.filter(
            pk=attachment_id, message__ticket__user=request.user, message__is_internal=False
        ).first()
        if attachment is None:
            raise Http404
        return _file_response(attachment)


class AdminAttachmentView(APIView):
    """Support staff download."""

    permission_classes = [has_permission(TICKET_VIEW)]

    def get(self, request: Request, attachment_id: int) -> FileResponse:
        attachment = TicketAttachment.objects.filter(pk=attachment_id).first()
        if attachment is None:
            raise Http404
        return _file_response(attachment)
