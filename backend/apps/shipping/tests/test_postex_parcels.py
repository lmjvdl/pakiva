from unittest.mock import MagicMock, patch

import httpx
import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.geo.tests.helpers import tehran_city
from apps.orders.models import Order, OrderStatus
from apps.orders.services.status import mark_order_paid
from apps.shipping.models import CarrierCity, Shipment, ShippingOrigin, ShippingProvider, ShippingProviderKind
from apps.shipping.services.postex import PostexError
from apps.shipping.services.postex_cities import CARRIER
from apps.shipping.services.shipment import extract_parcel_numbers, register_order_parcel, sync_shipments

POST = "apps.shipping.services.postex.httpx.post"
GET = "apps.shipping.services.postex.httpx.get"
WEBHOOK = "/api/shipping/postex/webhook/"
TOKEN = "hook-token"


def _registration(parcel_no: int = 3420987941173, ok: bool = True) -> MagicMock:
    response = MagicMock(is_success=True)
    result = {"isSuccess": ok, "message": "no wallet"}
    if ok:
        result["data"] = {"parcel_no": parcel_no, "shipments": [{
            "tracking": {"barcode": "SH1", "tracking_number": "PX1", "tracking_url": "https://postex.ir/r?barcode=PX1"},
            "shipping_rate": {"total_amount": 1_833_700},
        }]}
    response.json.return_value = {"order_no": 1, "result": [result]}
    return response


def _status(group: int, name: str) -> MagicMock:
    response = MagicMock()
    response.json.return_value = {"status_name": name, "parent": {"code": group, "name": "X"}}
    return response


@pytest.fixture
def paid_order(db) -> Order:
    city = tehran_city()
    origin = ShippingOrigin.load()
    origin.province, origin.city = city.province, city
    origin.address_line, origin.postal_code = "Valiasr 1", "1111111111"
    origin.sender_name, origin.sender_mobile = "Shop Owner", "۰۹۱۲۰۰۰۰۰۰۰"
    origin.save()
    CarrierCity.objects.create(carrier=CARRIER, city=city, code=1)
    provider = ShippingProvider.objects.create(
        kind=ShippingProviderKind.POSTEX, title="پستکس", is_default=True, courier_code="POSTEX_EXPRESS",
        service_type="DGX_STANDARD", box_type_id=7, collection_type="courier_drop_off",
    )
    user = User.objects.create(username="09121111111", mobile="09121111111")
    return Order.objects.create(
        number="PK000000001", user=user, status=OrderStatus.PAID, receiver_name="Ali Rezaei", receiver_mobile="09120000001",
        province=city.province.name, city=city.name, postal_code="1234567890", address_line="Street 2", items_total=1_000_000,
        total=1_100_000, shipping_provider=provider.title, shipping_provider_ref=provider, destination_city=city,
        parcel_weight_grams=5000, parcel_length_cm=30, parcel_width_cm=30, parcel_height_cm=30,
    )


@pytest.mark.django_db
def test_register_creates_shipment_without_exposing_the_tracking_code(paid_order, settings) -> None:
    settings.POSTEX_API_KEY = "key"
    with patch(POST, return_value=_registration()) as post:
        shipment = register_order_parcel(paid_order.pk)
    body = post.call_args.kwargs["json"]
    parcel = body["parcels"][0]
    assert parcel["custom_order_no"] == paid_order.number and parcel["ready_to_accept"] is True
    assert parcel["parcel_properties"]["total_value"] == paid_order.items_total * 10 and parcel["parcel_properties"]["total_value_currency"] == "IRR"
    assert body["collection_type"] == "courier_drop_off" and "lat" not in parcel["from"]["location"]
    assert parcel["from"]["location"]["city_id"] == 1 and parcel["from"]["contact"]["mobile_no"] == "09120000000"
    assert parcel["parcel_properties"]["box_type_id"] == 7 and parcel["courier"]["name"] == "POSTEX_EXPRESS"
    assert post.call_args.kwargs["headers"] == {"x-api-key": "key"}
    paid_order.refresh_from_db()
    assert shipment.parcel_no == 3420987941173 and shipment.carrier_cost == 183_370
    assert shipment.tracking_number == "PX1" and paid_order.tracking_code == ""


@pytest.mark.django_db
def test_register_is_idempotent(paid_order) -> None:
    with patch(POST, return_value=_registration()) as post:
        register_order_parcel(paid_order.pk)
        register_order_parcel(paid_order.pk)
    assert post.call_count == 1 and Shipment.objects.count() == 1


@pytest.mark.django_db
def test_register_failure_raises_and_creates_nothing(paid_order) -> None:
    with patch(POST, return_value=_registration(ok=False)), pytest.raises(PostexError):
        register_order_parcel(paid_order.pk)
    with patch(POST, side_effect=httpx.ConnectError("down")), pytest.raises(PostexError):
        register_order_parcel(paid_order.pk)
    assert not Shipment.objects.exists()


@pytest.mark.django_db
def test_non_postex_or_cancelled_orders_are_skipped(paid_order) -> None:
    paid_order.status = OrderStatus.CANCELLED
    paid_order.save()
    with patch(POST) as post:
        assert register_order_parcel(paid_order.pk) is None
    post.assert_not_called()


@pytest.mark.django_db
def test_marking_paid_queues_registration(paid_order, django_capture_on_commit_callbacks) -> None:
    paid_order.status = OrderStatus.PENDING_PAYMENT
    paid_order.save()
    with patch("celery_tasks.shipping.register_parcel.delay") as queued, django_capture_on_commit_callbacks(execute=True):
        mark_order_paid(paid_order.pk)
    queued.assert_called_once_with(paid_order.pk)


@pytest.fixture
def shipment(paid_order) -> Shipment:
    return Shipment.objects.create(order=paid_order, provider=paid_order.shipping_provider_ref, parcel_no=11, tracking_number="PX1")


@pytest.mark.django_db
def test_sync_moves_order_through_shipped_to_delivered(shipment) -> None:
    with patch(GET, return_value=_status(3, "IN_TRANSIT")):
        assert sync_shipments() == 1
    shipment.refresh_from_db()
    shipment.order.refresh_from_db()
    assert shipment.order.status == OrderStatus.SHIPPED and not shipment.is_finished
    with patch(GET, return_value=_status(4, "DELIVERED")):
        sync_shipments([11])
    shipment.refresh_from_db()
    shipment.order.refresh_from_db()
    assert shipment.order.status == OrderStatus.DELIVERED and shipment.is_finished
    with patch(GET) as get:
        assert sync_shipments() == 0
    get.assert_not_called()


@pytest.mark.django_db
def test_delivered_straight_from_paid_passes_through_shipped(shipment) -> None:
    with patch(GET, return_value=_status(4, "DELIVERED")):
        sync_shipments()
    shipment.order.refresh_from_db()
    assert shipment.order.status == OrderStatus.DELIVERED
    assert list(shipment.order.events.values_list("status", flat=True))[-2:] == [OrderStatus.SHIPPED, OrderStatus.DELIVERED]


@pytest.mark.django_db
def test_early_status_leaves_order_untouched_and_failure_is_isolated(shipment) -> None:
    with patch(GET, return_value=_status(7, "PICKUP_PENDING")):
        sync_shipments()
    shipment.order.refresh_from_db()
    assert shipment.order.status == OrderStatus.PAID
    with patch(GET, side_effect=httpx.ConnectError("down")):
        assert sync_shipments() == 0


def test_extract_parcel_numbers_from_any_shape() -> None:
    assert extract_parcel_numbers({"event": {"parcel_no": 5}, "items": [{"parcelNo": "7"}]}) == [5, 7]
    assert extract_parcel_numbers({"nothing": 1}) == []


@pytest.mark.django_db
def test_webhook_rejects_missing_or_wrong_token(settings) -> None:
    settings.POSTEX_WEBHOOK_TOKEN = TOKEN
    client = APIClient()
    with patch("celery_tasks.shipping.sync_parcels.delay") as queued:
        assert client.post(WEBHOOK, {}, format="json").status_code == 403
        assert client.post(WEBHOOK, {}, format="json", HTTP_X_WEBHOOK_TOKEN="nope").status_code == 403
    queued.assert_not_called()


@pytest.mark.django_db
def test_webhook_rejects_everything_when_token_not_configured(settings) -> None:
    settings.POSTEX_WEBHOOK_TOKEN = ""
    assert APIClient().post(WEBHOOK, {}, format="json", HTTP_X_WEBHOOK_TOKEN="").status_code == 403


@pytest.mark.django_db
@pytest.mark.parametrize("header,value", [("HTTP_AUTHORIZATION", f"Bearer {TOKEN}"), ("HTTP_X_WEBHOOK_TOKEN", TOKEN), ("HTTP_X_POSTEX_TOKEN", TOKEN)])
def test_webhook_accepts_token_and_queues_sync(settings, header, value) -> None:
    settings.POSTEX_WEBHOOK_TOKEN = TOKEN
    with patch("celery_tasks.shipping.sync_parcels.delay") as queued:
        response = APIClient().post(WEBHOOK, {"data": {"parcel_no": 11}}, format="json", **{header: value})
    assert response.status_code == 200 and response.json()["success"] is True
    queued.assert_called_once_with([11])


@pytest.mark.django_db
def test_webhook_without_parcel_syncs_everything(settings) -> None:
    settings.POSTEX_WEBHOOK_TOKEN = TOKEN
    with patch("celery_tasks.shipping.sync_parcels.delay") as queued:
        APIClient().post(WEBHOOK, {"x": 1}, format="json", HTTP_X_WEBHOOK_TOKEN=TOKEN)
    queued.assert_called_once_with(None)


LABEL = "/api/admin/shipping/shipments/{}/label/"


@pytest.fixture
def admin_client(db) -> APIClient:
    client = APIClient()
    client.force_authenticate(User.objects.create(username="root", mobile="09100000000", is_superuser=True, is_staff=True))
    return client


@pytest.mark.django_db
def test_label_streams_the_carrier_pdf(admin_client, shipment) -> None:
    pdf = MagicMock(content=b"%PDF-1.4 label")
    with patch(GET, return_value=pdf) as get:
        response = admin_client.get(LABEL.format(shipment.order_id))
    assert response.status_code == 200 and response["Content-Type"] == "application/pdf"
    assert response.content == b"%PDF-1.4 label" and get.call_args.args[0].endswith("/parcels/11/label")


@pytest.mark.django_db
def test_label_errors_are_reported_with_a_message(admin_client, shipment, paid_order) -> None:
    with patch(GET, return_value=MagicMock(content=b"{}")):
        assert admin_client.get(LABEL.format(shipment.order_id)).status_code == 502
    with patch(GET, side_effect=httpx.ConnectError("down")):
        assert admin_client.get(LABEL.format(shipment.order_id)).status_code == 502
    other = Order.objects.create(
        number="PK000000002", user=paid_order.user, receiver_name="x", receiver_mobile="09120000001", province="p", city="c",
        postal_code="1234567890", address_line="a", items_total=1, total=1,
    )
    assert admin_client.get(LABEL.format(other.pk)).status_code == 404


@pytest.mark.django_db
def test_label_requires_admin(shipment) -> None:
    assert APIClient().get(LABEL.format(shipment.order_id)).status_code in (401, 403)
