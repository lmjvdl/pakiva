from django.db.models import QuerySet
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounting import messages
from apps.accounting.models import PostingFailure, TaxSettings
from apps.accounting.posting.registry import retry_failure
from apps.accounting.serializers.posting import PostingFailureSerializer, TaxSettingsSerializer
from apps.accounting.views.ledger import ReadWritePermission
from apps.common.exceptions import DomainError
from apps.common.responses import success_response


class PostingFailureViewSet(ReadWritePermission, mixins.ListModelMixin, viewsets.GenericViewSet):
    """Admin: business events that could not be booked, with a retry button."""

    serializer_class = PostingFailureSerializer
    filterset_fields = ("source_type",)

    def get_queryset(self) -> QuerySet[PostingFailure]:
        queryset = PostingFailure.objects.all()
        return queryset if self.request.query_params.get("all") else queryset.filter(resolved_at__isnull=True)

    @action(detail=True, methods=["post"])
    def retry(self, request: Request, pk: str | None = None) -> Response:
        failure = self.get_object()
        if not retry_failure(failure):
            raise DomainError(failure.error if failure.resolved_at is None else messages.POSTING_UNKNOWN_RULE)
        return success_response(PostingFailureSerializer(failure).data, message=messages.POSTING_RETRIED)


class TaxSettingsView(ReadWritePermission, APIView):
    """Admin: VAT switch and rate (singleton)."""

    def get(self, request: Request) -> Response:
        return success_response(TaxSettingsSerializer(TaxSettings.load()).data)

    def put(self, request: Request) -> Response:
        serializer = TaxSettingsSerializer(TaxSettings.load(), data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return success_response(serializer.data, message=messages.TAX_SAVED)


