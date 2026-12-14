from rest_framework.routers import DefaultRouter

from apps.accounting.views.party import PartyViewSet
from apps.accounting.views.ledger import AccountViewSet, FiscalYearViewSet, JournalEntryViewSet

router = DefaultRouter()
router.register("accounts", AccountViewSet, basename="admin-account")
router.register("fiscal-years", FiscalYearViewSet, basename="admin-fiscal-year")
router.register("parties", PartyViewSet, basename="admin-party")
router.register("entries", JournalEntryViewSet, basename="admin-journal-entry")
admin_urlpatterns = router.urls
