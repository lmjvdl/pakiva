from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from apps.common.exceptions import DomainError
from apps.common.responses import success_response
from apps.marketing import messages
from apps.marketing.serializers.marketing import ConsentSerializer, DiscountCheckSerializer, UnsubscribeSerializer
from apps.marketing.services import consent, discount


class ConsentView(APIView):
    """GET/PUT: the signed-in customer's promotional SMS choice."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        return success_response({"is_subscribed": consent.is_subscribed(request.user)})

    def put(self, request: Request) -> Response:
        serializer = ConsentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        subscribed = serializer.validated_data["is_subscribed"]
        consent.set_consent(request.user, subscribed)
        return success_response({"is_subscribed": subscribed}, messages.CONSENT_ON if subscribed else messages.CONSENT_OFF)


class UnsubscribeView(APIView):
    """POST: opt out through the signed link in a campaign SMS; no login needed."""

    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request: Request) -> Response:
        serializer = UnsubscribeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not consent.unsubscribe_with_token(serializer.validated_data["token"]):
            raise DomainError(messages.UNSUBSCRIBE_LINK_INVALID)
        return success_response(None, messages.UNSUBSCRIBED)


class DiscountCheckView(APIView):
    """POST: preview a code against a cart total."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    def post(self, request: Request) -> Response:
        serializer = DiscountCheckSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        code, amount = discount.validate_code(serializer.validated_data["code"], request.user, serializer.validated_data["items_total"])
        return success_response({"code": code.code, "discount_amount": amount}, messages.CODE_VALID)
