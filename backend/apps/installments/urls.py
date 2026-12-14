from rest_framework.routers import DefaultRouter

from apps.installments.views.contract import ContractViewSet, InstallmentViewSet, PlanViewSet

router = DefaultRouter()
router.register("plans", PlanViewSet, basename="admin-installment-plan")
router.register("contracts", ContractViewSet, basename="admin-installment-contract")
router.register("installments", InstallmentViewSet, basename="admin-installment")
admin_urlpatterns = router.urls
