from rest_framework.routers import DefaultRouter

from apps.inventory.views.in_store_sale import InStoreSaleViewSet
from apps.inventory.views.purchasing import ReceiptViewSet, SupplierViewSet
from apps.inventory.views.units import StockUnitViewSet
from apps.inventory.views.stock import MovementViewSet, StockViewSet
from apps.inventory.views.stocktake import StocktakeViewSet

router = DefaultRouter()
router.register("stock", StockViewSet, basename="admin-stock")
router.register("suppliers", SupplierViewSet, basename="admin-supplier")
router.register("receipts", ReceiptViewSet, basename="admin-receipt")
router.register("stocktakes", StocktakeViewSet, basename="admin-stocktake")
router.register("in-store-sales", InStoreSaleViewSet, basename="admin-in-store-sale")
router.register("units", StockUnitViewSet, basename="admin-stock-unit")
router.register("movements", MovementViewSet, basename="admin-stock-movement")
admin_urlpatterns = router.urls
