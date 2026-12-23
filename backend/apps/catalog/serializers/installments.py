from dataclasses import asdict

from apps.payments.models import PaymentGateway
from apps.payments.selectors.gateway import installment_gateways
from apps.payments.services.installments import installment_offer

CONTEXT_KEY = "installment_gateways"


class InstallmentsMixin:
    """Adds credit offers to a price; the gateways are read once per response and kept in the shared context."""

    def _installment_gateways(self) -> list[PaymentGateway]:
        context = self.context
        if CONTEXT_KEY not in context:
            context[CONTEXT_KEY] = installment_gateways()
        return context[CONTEXT_KEY]

    def installment_offers(self, price: int) -> list[dict[str, object]]:
        offers = (installment_offer(gateway, price) for gateway in self._installment_gateways())
        return [asdict(offer) for offer in offers if offer]
