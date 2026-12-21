from django.urls import path

from apps.documents.views.documents import ContractDocumentView, InStoreSaleDocumentView, OrderDocumentView, StoreProfileView

admin_urlpatterns = [
    path("store-profile/", StoreProfileView.as_view(), name="admin-store-profile"),
    path("contracts/<int:pk>/", ContractDocumentView.as_view(), name="admin-document-contract"),
    path("orders/<int:pk>/", OrderDocumentView.as_view(), name="admin-document-order"),
    path("in-store-sales/<int:pk>/", InStoreSaleDocumentView.as_view(), name="admin-document-sale"),
]
