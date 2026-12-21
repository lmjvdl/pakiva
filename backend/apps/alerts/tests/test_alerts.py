import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.alerts.models import AlertKind, ProductAlert
from apps.alerts.services.alerts import notify_back_in_stock, notify_price_drop
from apps.catalog.models import Product
from apps.catalog.tests.factories import ProductFactory
from apps.inventory.models import MovementKind
from apps.inventory.services.stock import change_stock
from apps.sms.models import SmsLog


@pytest.fixture
def user(db) -> User:
    return User.objects.create(username="09120000001", mobile="09120000001")


@pytest.fixture
def api(user) -> APIClient:
    client = APIClient()
    client.force_authenticate(user)
    return client


def _sms_texts() -> list[str]:
    return list(SmsLog.objects.values_list("text", flat=True))


@pytest.mark.django_db
def test_back_in_stock_alert_fires_once_when_restocked(api, user, django_capture_on_commit_callbacks) -> None:
    product = ProductFactory(stock=0)
    response = api.post("/api/alerts/", {"product_id": product.pk, "kind": AlertKind.BACK_IN_STOCK})
    assert response.status_code == 201
    assert response.json()["message"]
    with django_capture_on_commit_callbacks(execute=True):
        change_stock(product_id=product.pk, delta=5, kind=MovementKind.INITIAL)
    assert len([text for text in _sms_texts() if product.title in text]) == 1
    assert ProductAlert.objects.get().notified_at is not None
    with django_capture_on_commit_callbacks(execute=True):
        change_stock(product_id=product.pk, delta=-5, kind=MovementKind.MANUAL_EDIT)
        change_stock(product_id=product.pk, delta=5, kind=MovementKind.MANUAL_EDIT)
    assert len([text for text in _sms_texts() if product.title in text]) == 1


@pytest.mark.django_db
def test_back_in_stock_refused_while_in_stock(api) -> None:
    product = ProductFactory(stock=3)
    response = api.post("/api/alerts/", {"product_id": product.pk, "kind": AlertKind.BACK_IN_STOCK})
    assert response.status_code == 400
    assert not ProductAlert.objects.exists()


@pytest.mark.django_db
def test_price_drop_fires_only_below_baseline(api) -> None:
    product = ProductFactory(stock=4, price=1_000_000, discount_percent=0)
    api.post("/api/alerts/", {"product_id": product.pk, "kind": AlertKind.PRICE_DROP})
    assert notify_price_drop(product.pk) == 0
    Product.objects.filter(pk=product.pk).update(price=900_000)
    assert notify_price_drop(product.pk) == 1
    assert any("900,000" in text for text in _sms_texts())
    assert notify_price_drop(product.pk) == 0


@pytest.mark.django_db
def test_resubscribing_rearms_and_user_can_cancel(api) -> None:
    product = ProductFactory(stock=0)
    api.post("/api/alerts/", {"product_id": product.pk, "kind": AlertKind.BACK_IN_STOCK})
    Product.objects.filter(pk=product.pk).update(stock=2)
    assert notify_back_in_stock(product.pk) == 1
    Product.objects.filter(pk=product.pk).update(stock=0)
    api.post("/api/alerts/", {"product_id": product.pk, "kind": AlertKind.BACK_IN_STOCK})
    alert = ProductAlert.objects.get()
    assert alert.notified_at is None
    assert api.delete(f"/api/alerts/{alert.pk}/").status_code == 200
    assert not ProductAlert.objects.exists()


@pytest.mark.django_db
def test_alerts_require_login_and_are_private(user) -> None:
    assert APIClient().post("/api/alerts/", {"product_id": 1, "kind": "price_drop"}).status_code in (401, 403)
    product = ProductFactory(stock=0)
    alert = ProductAlert.objects.create(user=user, product=product, kind=AlertKind.BACK_IN_STOCK)
    other = APIClient()
    other.force_authenticate(User.objects.create(username="09120000002", mobile="09120000002"))
    assert other.delete(f"/api/alerts/{alert.pk}/").status_code == 404
