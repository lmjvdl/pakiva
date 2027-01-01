from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import SeenTour, User
from apps.accounts.serializers.tours import SeenTourSerializer
from apps.common.responses import success_response
from apps.rbac.permissions import IsAdminStaff


def _seen(user: User) -> dict[str, int]:
    return dict(SeenTour.objects.filter(user=user).values_list("tour", "version"))


class SeenToursView(APIView):
    """Admin: guided tours the signed-in staff member has already been shown, as `{tour: version}`."""

    permission_classes = [IsAdminStaff]

    def get(self, request: Request) -> Response:
        return success_response(_seen(request.user))

    def post(self, request: Request) -> Response:
        serializer = SeenTourSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        SeenTour.objects.update_or_create(user=request.user, tour=data["tour"], defaults={"version": data["version"]})
        return success_response(_seen(request.user))
