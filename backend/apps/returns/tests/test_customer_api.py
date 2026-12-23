import json

import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.orders.models import Order
from apps.returns import messages
from apps.returns.models import ReturnRequest, ReturnStatus
from apps.returns.tests.conftest import REFUND_ACCOUNT, make_order, photo

IBAN = "IR062960000000100324200001"


def body(order: Order, reason, *, quantity: int = 1, **extra) -> dict:
    item = order.items.get()
    return {"order_number": order.number, "items": json.dumps([{"order_item": item.pk, "quantity": quantity, "reason": reason.pk, "note": "x"}]), **REFUND_ACCOUNT, **extra}


def post(api: APIClient, data: dict, photos: list | None = None):
    return api.post("/api/returns/requests/", {**data, **({"photos": photos} if photos else {})}, format="multipart")


@pytest.mark.django_db
def test_policy_is_public_and_lists_active_reasons(store_reason, customer_reason) -> None:
    store_reason.is_active = False
    store_reason.save()
    data = APIClient().get("/api/returns/policy/").json()["data"]
    assert data["window_days"] == 7 and data["is_enabled"] is True
    assert [r["title"] for r in data["reasons"]] == [customer_reason.title]
    assert "fault" not in data["reasons"][0]


@pytest.mark.django_db
def test_create_request_snapshots_lines_and_logs_first_event(api, order, customer_reason, sms_templates) -> None:
    response = post(api, body(order, customer_reason, quantity=2, refund_iban="ir06 2960 0000 0010 0324 2000 01", refund_holder="علی رضایی"))
    assert response.status_code == 201, response.json()
    data = response.json()["data"]
    assert data["status"] == "requested" and data["refund_iban"] == IBAN
    assert data["items"][0]["quantity"] == 2 and data["items"][0]["unit_price"] == 80_000
    assert [e["status"] for e in data["timeline"]] == ["requested"]
    assert ReturnRequest.objects.get().order == order


@pytest.mark.django_db
def test_quantity_cannot_exceed_what_is_left(api, order, customer_reason) -> None:
    assert post(api, body(order, customer_reason, quantity=2)).status_code == 201
    response = post(api, body(order, customer_reason, quantity=2))
    assert response.status_code == 400
    assert "(1)" in response.json()["message"]
    assert post(api, body(order, customer_reason, quantity=1)).status_code == 201
    assert post(api, body(order, customer_reason, quantity=1)).json()["message"] == messages.NOTHING_TO_RETURN


@pytest.mark.django_db
def test_cancelled_request_frees_its_units(api, order, customer_reason) -> None:
    number = post(api, body(order, customer_reason, quantity=3)).json()["data"]["number"]
    assert api.post(f"/api/returns/requests/{number}/cancel/").status_code == 200
    assert post(api, body(order, customer_reason, quantity=3)).status_code == 201


@pytest.mark.django_db
def test_reason_requiring_photo_needs_one(api, order, store_reason) -> None:
    refused = post(api, body(order, store_reason))
    assert refused.status_code == 400 and store_reason.title in refused.json()["message"]
    assert post(api, body(order, store_reason), [photo()]).status_code == 201


@pytest.mark.django_db
def test_fake_image_is_rejected(api, order, store_reason) -> None:
    from django.core.files.uploadedfile import SimpleUploadedFile

    fake = SimpleUploadedFile("a.png", b"not an image at all", content_type="image/png")
    assert post(api, body(order, store_reason), [fake]).json()["message"] == messages.PHOTO_INVALID


@pytest.mark.django_db
def test_non_returnable_line_is_refused(api, user, customer_reason) -> None:
    other = make_order(user, returnable=False)
    assert post(api, body(other, customer_reason)).status_code == 400


@pytest.mark.django_db
def test_someone_elses_order_is_not_found(api, customer_reason) -> None:
    stranger = make_order(User.objects.create(username="09130000000", mobile="09130000000"))
    assert post(api, body(stranger, customer_reason)).status_code == 404


@pytest.mark.django_db
def test_bad_iban_is_a_validation_error(api, order, customer_reason) -> None:
    response = post(api, body(order, customer_reason, refund_iban="IR12"))
    assert response.status_code == 400 and "refund_iban" in response.json()["errors"]


@pytest.mark.django_db
def test_order_detail_exposes_return_info_and_requests(api, order, customer_reason) -> None:
    before = api.get(f"/api/shop/orders/{order.number}/").json()["data"]
    assert before["return_info"]["eligible"] is True and before["items"][0]["returnable_quantity"] == 3
    post(api, body(order, customer_reason, quantity=3))
    after = api.get(f"/api/shop/orders/{order.number}/").json()["data"]
    assert after["return_info"]["eligible"] is False and after["items"][0]["returnable_quantity"] == 0
    assert after["returns"][0]["status"] == "requested"


@pytest.mark.django_db
def test_customer_only_sees_own_requests(api, order, customer_reason) -> None:
    number = post(api, body(order, customer_reason)).json()["data"]["number"]
    other = APIClient()
    other.force_authenticate(User.objects.create(username="09140000000", mobile="09140000000"))
    assert other.get("/api/returns/requests/").json()["data"]["results"] == []
    assert other.get(f"/api/returns/requests/{number}/").status_code == 404


@pytest.mark.django_db
def test_customer_can_add_tracking_and_iban_until_refund(api, order, customer_reason) -> None:
    number = post(api, body(order, customer_reason)).json()["data"]["number"]
    response = api.patch(f"/api/returns/requests/{number}/", {"return_tracking_code": "RR123", **REFUND_ACCOUNT}, format="json")
    assert response.status_code == 200 and response.json()["data"]["return_tracking_code"] == "RR123"
    ReturnRequest.objects.filter(number=number).update(status=ReturnStatus.REFUNDED)
    assert api.patch(f"/api/returns/requests/{number}/", {"return_tracking_code": "X"}, format="json").status_code == 400


@pytest.mark.django_db
def test_photo_download_is_private_to_the_owner(api, order, store_reason) -> None:
    data = post(api, body(order, store_reason), [photo()]).json()["data"]
    url = data["photos"][0]["url"]
    assert api.get(url).status_code == 200
    assert APIClient().get(url).status_code in (401, 403)
    stranger = APIClient()
    stranger.force_authenticate(User.objects.create(username="09150000001", mobile="09150000001"))
    assert stranger.get(url).status_code == 404


@pytest.mark.django_db
@pytest.mark.parametrize(("change", "field"), [
    ({"refund_iban": ""}, "refund_iban"), ({"refund_holder": ""}, "refund_holder"), ({"owner_confirmed": False}, "owner_confirmed"),
])
def test_refund_account_of_the_buyer_is_required(api, order, customer_reason, change: dict, field: str) -> None:
    response = post(api, body(order, customer_reason) | change)
    assert response.status_code == 400 and field in response.json()["errors"]
