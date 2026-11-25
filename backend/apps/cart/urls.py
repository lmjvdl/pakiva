from django.urls import path

from apps.cart.views.cart import CartItemDetailView, CartItemsView, CartMergeView, CartView, GuestCartPreviewView

urlpatterns = [
    path("", CartView.as_view(), name="cart"),
    path("items/", CartItemsView.as_view(), name="cart-items"),
    path("items/<int:product_id>/", CartItemDetailView.as_view(), name="cart-item"),
    path("merge/", CartMergeView.as_view(), name="cart-merge"),
    path("guest-preview/", GuestCartPreviewView.as_view(), name="cart-guest-preview"),
]
