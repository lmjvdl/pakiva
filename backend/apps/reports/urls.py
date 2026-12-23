from django.urls import path

from apps.reports.views import reports as v

urlpatterns = [
    path("overview/", v.OverviewReportView.as_view()),
    path("sales/", v.SalesReportView.as_view()),
    path("products/", v.ProductsReportView.as_view()),
    path("variants/", v.VariantsReportView.as_view()),
    path("categories/", v.CategoriesReportView.as_view()),
    path("brands/", v.BrandsReportView.as_view()),
    path("owners/", v.OwnersReportView.as_view()),
    path("discounts/", v.DiscountsReportView.as_view()),
    path("customers/", v.CustomersReportView.as_view()),
    path("inventory/", v.InventoryReportView.as_view()),
    path("payments/", v.PaymentsReportView.as_view()),
    path("orders/", v.OrdersReportView.as_view()),
    path("tickets/", v.TicketsReportView.as_view()),
    path("returns/", v.ReturnsReportView.as_view()),
]
