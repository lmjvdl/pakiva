from django.urls import path

from apps.accounting.views.reports import BalanceSheetView, CsvExportView, IncomeStatementView, LedgerView, VatReportView
from rest_framework.routers import DefaultRouter

from apps.accounting.views.posting import PostingFailureViewSet, TaxSettingsView
from apps.accounting.views.party import PartyViewSet
from apps.accounting.views.ledger import AccountViewSet, FiscalYearViewSet, JournalEntryViewSet

router = DefaultRouter()
router.register("accounts", AccountViewSet, basename="admin-account")
router.register("fiscal-years", FiscalYearViewSet, basename="admin-fiscal-year")
router.register("parties", PartyViewSet, basename="admin-party")
router.register("posting-failures", PostingFailureViewSet, basename="admin-posting-failure")
router.register("entries", JournalEntryViewSet, basename="admin-journal-entry")
report_urls = [
    path("reports/income-statement/", IncomeStatementView.as_view(), name="admin-report-income"),
    path("reports/balance-sheet/", BalanceSheetView.as_view(), name="admin-report-balance"),
    path("reports/vat/", VatReportView.as_view(), name="admin-report-vat"),
    path("reports/export/<str:name>/", CsvExportView.as_view(), name="admin-report-export"),
    path("reports/ledger/", LedgerView.as_view(), name="admin-report-ledger"),
]
admin_urlpatterns = [*report_urls, path("tax-settings/", TaxSettingsView.as_view(), name="admin-tax-settings"), *router.urls]
