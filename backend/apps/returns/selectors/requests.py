from django.db.models import QuerySet

from apps.returns.models import ReturnRequest


def requests_queryset() -> QuerySet[ReturnRequest]:
    """Requests with everything the serializers read, so lists stay constant-query."""
    return ReturnRequest.objects.select_related("order", "user").prefetch_related("items", "photos", "events")
