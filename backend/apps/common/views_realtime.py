from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.responses import success_response
from apps.common.ws_auth import issue_ticket
from apps.rbac.permissions import IsAdminStaff


class RealtimeTicketView(APIView):
    """Issue a short-lived, single-use ticket the browser trades for a WebSocket connection
    (the JWT access token already proves who the admin is, but a native WebSocket can't carry it
    as an Authorization header)."""

    permission_classes = [IsAdminStaff]

    def post(self, request: Request) -> Response:
        return success_response({"ticket": issue_ticket(request.user)})
