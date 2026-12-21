from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.cart.selectors.cart import build_cart_view, cart_pairs, held_units
from apps.cart.serializers.cart import CartItemInputSerializer, CartPairsSerializer, CartQuantitySerializer
from apps.cart.services import cart as cart_service
from apps.common import messages
from apps.common.responses import success_response


def _cart_response(request: Request, message: str = messages.OK) -> Response:
    return success_response(build_cart_view(cart_pairs(request.user), {"request": request}, held_units(request.user)), message)


class CartView(APIView):
    """The authenticated user's cart."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        return _cart_response(request)

    def delete(self, request: Request) -> Response:
        cart_service.clear(request.user)
        return _cart_response(request, messages.CART_CLEARED)


class CartItemsView(APIView):
    """Add a product to the cart."""

    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        serializer = CartItemInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        cart_service.add_item(request.user, data["product_id"], data["variant_id"], data["quantity"])
        return _cart_response(request, messages.CART_ADDED)


class CartItemDetailView(APIView):
    """Set quantity or remove one line."""

    permission_classes = [IsAuthenticated]

    def patch(self, request: Request, product_id: int) -> Response:
        serializer = CartQuantitySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart_service.set_quantity(request.user, product_id, serializer.validated_data["variant_id"], serializer.validated_data["quantity"])
        return _cart_response(request, messages.CART_UPDATED)

    def delete(self, request: Request, product_id: int) -> Response:
        variant = request.query_params.get("variant_id", "")
        cart_service.set_quantity(request.user, product_id, int(variant) if variant.isdigit() else None, 0)
        return _cart_response(request, messages.CART_REMOVED)


class CartMergeView(APIView):
    """Merge a guest cart (client-side) into the user's cart after login."""

    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        serializer = CartPairsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart_service.merge_guest_items(request.user, serializer.to_pairs())
        return _cart_response(request, messages.CART_MERGED)


class GuestCartPreviewView(APIView):
    """Price a guest cart without authentication."""

    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        serializer = CartPairsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return success_response(build_cart_view(serializer.to_pairs(), {"request": request}))
