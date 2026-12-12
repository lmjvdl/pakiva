from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.buyerphotos.models import PhotoSubmission
from apps.buyerphotos.selectors import photos as selectors
from apps.buyerphotos.serializers.photo import OwnSubmissionSerializer, PublicPhotoSerializer, SubmissionWriteSerializer
from apps.buyerphotos.services import photos as service
from apps.catalog.models import Product
from apps.common import messages
from apps.common.models import ModerationStatus
from apps.common.responses import success_response
from apps.common.throttles import WriteThrottleMixin
from apps.reviews.selectors.reviews import has_purchased


def _product(slug: str) -> Product:
    return get_object_or_404(Product, slug=slug, is_active=True)


class ProductBuyerPhotosView(WriteThrottleMixin, ListAPIView):
    """GET: approved buyer photos of a product (paginated). POST: submit up to 4 photos with descriptions."""

    serializer_class = PublicPhotoSerializer
    parser_classes = [MultiPartParser, FormParser]

    def get_permissions(self):
        return [IsAuthenticated()] if self.request.method == "POST" else [AllowAny()]

    def get_queryset(self):
        return selectors.public_photos(_product(self.kwargs["slug"]))

    def post(self, request: Request, slug: str) -> Response:
        serializer = SubmissionWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        submission = service.create_submission(
            request.user, _product(slug), request.FILES.getlist("photos"), serializer.validated_data.get("captions", []),
        )
        message = messages.BUYER_PHOTOS_CREATED if submission.status == ModerationStatus.APPROVED else messages.BUYER_PHOTOS_CREATED_PENDING
        return success_response(OwnSubmissionSerializer(submission).data, message, status.HTTP_201_CREATED)


class MyBuyerPhotosView(APIView):
    """The current user's submissions for the product, with their moderation state and remaining quota."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request, slug: str) -> Response:
        product = _product(slug)
        used = selectors.user_photo_count(request.user, product)
        return success_response({
            "submissions": OwnSubmissionSerializer(selectors.user_submissions(request.user, product), many=True).data,
            "remaining": max(settings.BUYER_PHOTOS_MAX_PER_PRODUCT - used, 0),
            "has_purchased": has_purchased(request.user, product),
        })


class BuyerPhotoSubmissionDetailView(APIView):
    """Delete the current user's own submission."""

    permission_classes = [IsAuthenticated]

    def delete(self, request: Request, pk: int) -> Response:
        get_object_or_404(PhotoSubmission, pk=pk, user=request.user).delete()
        return success_response(None, messages.BUYER_PHOTOS_DELETED)
