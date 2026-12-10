from django.http import FileResponse, Http404
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.views import APIView

from apps.common.files import private_file_response
from apps.rbac.permissions import has_permission
from apps.tickets.codenames import TICKET_VIEW
from apps.tickets.models import TicketAttachment


def _file_response(attachment: TicketAttachment) -> FileResponse:
    return private_file_response(attachment.file, attachment.original_name)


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
