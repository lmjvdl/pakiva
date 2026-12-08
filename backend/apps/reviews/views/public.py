from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product
from apps.common import messages
from apps.common.models import ModerationStatus
from apps.common.responses import success_response
from apps.common.throttles import WriteThrottleMixin
from apps.reviews.models import Review
from apps.reviews.selectors import reviews as selectors
from apps.reviews.serializers.review import OwnReviewSerializer, ReviewSerializer, ReviewWriteSerializer, VoteSerializer
from apps.reviews.services import reviews as service


def _product(slug: str) -> Product:
    return get_object_or_404(Product, slug=slug, is_active=True)


class ProductReviewsView(WriteThrottleMixin, ListAPIView):
    """GET: approved reviews of a product (sort, star filter, paginated). POST: add the current user's review."""

    serializer_class = ReviewSerializer

    def get_permissions(self):
        return [IsAuthenticated()] if self.request.method == "POST" else [AllowAny()]

    def get_queryset(self):
        params = self.request.query_params
        rating = int(params["rating"]) if params.get("rating", "").isdigit() else None
        return selectors.public_reviews(_product(self.kwargs["slug"]), sort=params.get("sort", "newest"), rating=rating)

    def post(self, request: Request, slug: str) -> Response:
        serializer = ReviewWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review = service.create_review(request.user, _product(slug), serializer.validated_data)
        message = messages.REVIEW_CREATED if review.status == ModerationStatus.APPROVED else messages.REVIEW_CREATED_PENDING
        return success_response(OwnReviewSerializer(review).data, message, status.HTTP_201_CREATED)


class ProductRatingSummaryView(APIView):
    """Average rating, count, star distribution and recommendation share."""

    permission_classes = [AllowAny]

    def get(self, request: Request, slug: str) -> Response:
        return success_response(selectors.rating_summary(_product(slug)))


class MyProductReviewView(APIView):
    """The current user's review of the product, their helpful votes and whether they bought it."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request, slug: str) -> Response:
        product = _product(slug)
        review = selectors.user_review(request.user, product)
        return success_response({
            "review": OwnReviewSerializer(review).data if review else None,
            "voted_ids": selectors.voted_review_ids(request.user, product),
            "has_purchased": selectors.has_purchased(request.user, product),
        })


class ReviewDetailView(WriteThrottleMixin, APIView):
    """Edit or delete the current user's own review."""

    permission_classes = [IsAuthenticated]

    def _own(self, request: Request, pk: int) -> Review:
        return get_object_or_404(Review.objects.select_related("user", "product"), pk=pk, user=request.user)

    def patch(self, request: Request, pk: int) -> Response:
        review = self._own(request, pk)
        serializer = ReviewWriteSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        review = service.update_review(review, serializer.validated_data)
        message = messages.REVIEW_UPDATED if review.status == ModerationStatus.APPROVED else messages.REVIEW_UPDATED_PENDING
        return success_response(OwnReviewSerializer(review).data, message)

    def delete(self, request: Request, pk: int) -> Response:
        self._own(request, pk).delete()
        return success_response(None, messages.REVIEW_DELETED)


class ReviewVoteView(WriteThrottleMixin, APIView):
    """Mark a published review as helpful (or remove the mark)."""

    permission_classes = [IsAuthenticated]

    def post(self, request: Request, pk: int) -> Response:
        serializer = VoteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review = get_object_or_404(Review, pk=pk)
        helpful = serializer.validated_data["helpful"]
        service.set_helpful(review, request.user, helpful)
        message = messages.REVIEW_VOTED if helpful else messages.REVIEW_VOTE_REMOVED
        return success_response({"helpful_count": review.helpful_count, "helpful": helpful}, message)
