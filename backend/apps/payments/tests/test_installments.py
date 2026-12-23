import pytest
from rest_framework.test import APIClient

from apps.catalog.tests.factories import ProductFactory
from apps.payments.models import GatewayKind, PaymentGateway
from apps.payments.services.installments import installment_offer


def build(**fields) -> PaymentGateway:
    return PaymentGateway(**({"title": "g", "kind": GatewayKind.SALAMPAY, "installment_months": 3, "installment_down_percent": 25} | fields))


def test_price_is_split_into_a_down_payment_and_equal_months() -> None:
    offer = installment_offer(build(), 4_000_000)
    assert offer and (offer.down_payment, offer.monthly, offer.months, offer.total) == (1_000_000, 1_000_000, 3, 4_000_000)


def test_commission_is_included_and_parts_always_cover_the_total() -> None:
    offer = installment_offer(build(fee_percent=9), 1_000_001)
    assert offer and offer.total == 1_090_002
    assert offer.down_payment + offer.monthly * offer.months >= offer.total
    assert offer.down_payment + offer.monthly * offer.months - offer.total < offer.months + 1


def test_no_offer_without_months_or_price() -> None:
    assert installment_offer(build(installment_months=0), 1_000) is None
    assert installment_offer(build(), 0) is None


@pytest.mark.django_db
def test_products_carry_the_offers_of_usable_credit_gateways() -> None:
    PaymentGateway.objects.filter(kind=GatewayKind.SALAMPAY).update(installment_months=3, installment_down_percent=25)
    product = ProductFactory(price=400_000)
    url = f"/api/catalog/products/{product.slug}/"
    assert APIClient().get(url).json()["data"]["installments"] == []  # the gateway has no key yet
    PaymentGateway.objects.filter(kind=GatewayKind.SALAMPAY).update(merchant_id="key")
    offers = APIClient().get(url).json()["data"]["installments"]
    assert [(offer["down_payment"], offer["monthly"], offer["months"]) for offer in offers] == [(100_000, 100_000, 3)]
