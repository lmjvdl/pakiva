from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.installments.views.contract import ContractViewSet, InstallmentViewSet, PlanViewSet, PortfolioView

router = DefaultRouter()
router.register("plans", PlanViewSet, basename="admin-installment-plan")
router.register("contracts", ContractViewSet, basename="admin-installment-contract")
router.register("installments", InstallmentViewSet, basename="admin-installment")
admin_urlpatterns = [path("portfolio/", PortfolioView.as_view(), name="admin-installment-portfolio"), *router.urls]
