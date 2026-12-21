from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.treasury.views.cheque import ChequeViewSet
from apps.treasury.views.money_accounts import BankAccountViewSet, MoneyAccountListView, CashBoxViewSet, PosTerminalViewSet
from apps.treasury.views.voucher import VoucherViewSet

router = DefaultRouter()
router.register("cash-boxes", CashBoxViewSet, basename="admin-cash-box")
router.register("bank-accounts", BankAccountViewSet, basename="admin-bank-account")
router.register("pos-terminals", PosTerminalViewSet, basename="admin-pos-terminal")
router.register("cheques", ChequeViewSet, basename="admin-cheque")
router.register("vouchers", VoucherViewSet, basename="admin-voucher")
admin_urlpatterns = [path("money-accounts/", MoneyAccountListView.as_view(), name="admin-money-accounts"), *router.urls]
