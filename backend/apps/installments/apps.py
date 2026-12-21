from django.apps import AppConfig


class InstallmentsConfig(AppConfig):
    """In-store installment sales: plans, contracts, schedules, collection, late fees and early settlement."""

    name = "apps.installments"

    def ready(self) -> None:
        from apps.installments.signals import cheque  # noqa: F401 - connects the cheque-cleared receiver
