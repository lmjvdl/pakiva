import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.models import Product
from apps.inventory.models import MovementKind, StockMovement
from apps.orders.models import OrderItem
from apps.returns import messages
from apps.returns.models import ReturnPolicy, ReturnRequest, ReturnStatus
from apps.returns.tests.conftest import act, inspect, make_order, open_request, photo
from apps.sms.models import SmsLog


@pytest.mark.django_db
def test_full_happy_path_restocks_refunds_and_updates_the_order_line(api, admin, order, approved) -> None:
    product = order.items.get().product
    stock_before = Product.objects.get(pk=product.pk).stock
    response = inspect(admin, approved, accepted=3, restock=3)
    assert response.status_code == 200 and response.json()["data"]["status"] == "received"
    assert Product.objects.get(pk=product.pk).stock == stock_before + 3
    assert StockMovement.objects.filter(kind=MovementKind.RETURN, delta=3, reference=order.number).exists()
    approved.refresh_from_db()
    assert approved.items_refund == 3 * 82_000 and approved.shipping_refund == 0
    done = act(admin, approved, "refund", {"reference": "TRX-1"})
    assert done.status_code == 200 and done.json()["data"]["refund_amount"] == 246_000
    line = OrderItem.objects.get(order=order)
    assert (line.returned_quantity, line.restocked_quantity) == (3, 3)
    assert [e["status"] for e in done.json()["data"]["timeline"]] == ["requested", "approved", "received", "refunded"]
    assert SmsLog.objects.filter(text=approved.number).count() == 4


@pytest.mark.django_db
def test_damaged_units_are_not_restocked(admin, approved, order) -> None:
    stock_before = Product.objects.get(pk=order.items.get().product_id).stock
    inspect(admin, approved, accepted=2, restock=0)
    assert Product.objects.get(pk=order.items.get().product_id).stock == stock_before
    act(admin, approved, "refund", {"reference": "T"})
    line = OrderItem.objects.get(order=order)
    assert (line.returned_quantity, line.restocked_quantity) == (2, 0)


@pytest.mark.django_db
def test_refund_adjustment_needs_a_note_and_stays_inside_the_order_total(admin, approved) -> None:
    inspect(admin, approved, accepted=3, restock=3)
    assert act(admin, approved, "refund", {"reference": "T", "adjustment": -10_000}).json()["message"] == messages.REFUND_ADJUSTMENT_NOTE_REQUIRED
    assert act(admin, approved, "refund", {"reference": "T", "adjustment": 999_999_999, "adjustment_note": "x"}).json()["message"] == messages.REFUND_EXCEEDS_ORDER
    assert act(admin, approved, "refund", {"reference": "T", "adjustment": -999_999_999, "adjustment_note": "x"}).json()["message"] == messages.REFUND_NEGATIVE
    assert act(admin, approved, "refund", {"reference": "", "adjustment": 0}).status_code == 400
    ok = act(admin, approved, "refund", {"reference": "T", "adjustment": -20_000, "adjustment_note": "هزینه‌ی بسته‌بندی"})
    assert ok.json()["data"]["refund_amount"] == 226_000


@pytest.mark.django_db
def test_shipping_is_refunded_only_for_a_full_store_fault_return(api, admin, order, store_reason, sms_templates) -> None:
    request = open_request(api, order, store_reason, photos=[photo()])
    act(admin, request, "approve")
    inspect(admin, request, accepted=3, restock=0)
    request.refresh_from_db()
    assert request.shipping_refund == 30_000 and request.refund_amount == 246_000 + 30_000


@pytest.mark.django_db
def test_no_shipping_refund_for_customer_choice_or_partial_or_when_policy_off(api, admin, user, customer_reason, store_reason, sms_templates) -> None:
    chosen = make_order(user)
    request = open_request(api, chosen, customer_reason)
    act(admin, request, "approve")
    inspect(admin, request, accepted=3, restock=3)
    request.refresh_from_db()
    assert request.shipping_refund == 0
    partial = make_order(user)
    request = open_request(api, partial, store_reason, quantity=2, photos=[photo()])
    act(admin, request, "approve")
    inspect(admin, request, accepted=2, restock=2)
    request.refresh_from_db()
    assert request.shipping_refund == 0
    ReturnPolicy.objects.update_or_create(defaults={"refund_shipping_on_store_fault": False})
    off = make_order(user)
    request = open_request(api, off, store_reason, photos=[photo()])
    act(admin, request, "approve")
    inspect(admin, request, accepted=3, restock=3)
    request.refresh_from_db()
    assert request.shipping_refund == 0


@pytest.mark.django_db
def test_nothing_accepted_rejects_the_request_with_a_reason(admin, approved) -> None:
    item = approved.items.get()
    payload = {"items": [{"id": item.pk, "accepted_quantity": 0, "restock_quantity": 0}]}
    assert act(admin, approved, "receive", payload).status_code == 400
    response = act(admin, approved, "receive", {**payload, "response": "کالا استفاده شده بود"})
    assert response.json()["data"]["status"] == "rejected"
    ReturnRequest.objects.get(pk=approved.pk)
    assert OrderItem.objects.get(order=approved.order).returned_quantity == 0


@pytest.mark.django_db
def test_rejected_request_frees_the_units(api, admin, order, customer_reason, sms_templates) -> None:
    request = open_request(api, order, customer_reason)
    assert act(admin, request, "reject").status_code == 400
    assert act(admin, request, "reject", {"response": "خارج از شرایط"}).json()["data"]["admin_response"] == "خارج از شرایط"
    open_request(api, order, customer_reason)


@pytest.mark.django_db
def test_invalid_transitions_and_inspection_input(admin, approved) -> None:
    assert act(admin, approved, "approve").status_code == 400
    assert act(admin, approved, "refund", {"reference": "T"}).status_code == 400
    item = approved.items.get()
    assert act(admin, approved, "receive", {"items": [{"id": item.pk, "accepted_quantity": 4, "restock_quantity": 0}]}).json()["message"] == messages.INSPECTION_ACCEPTED_EXCEEDED
    assert act(admin, approved, "receive", {"items": [{"id": item.pk, "accepted_quantity": 2, "restock_quantity": 3}]}).json()["message"] == messages.INSPECTION_RESTOCK_EXCEEDED
    assert act(admin, approved, "receive", {"items": [{"id": 9999, "accepted_quantity": 1, "restock_quantity": 0}]}).json()["message"] == messages.INSPECTION_INVALID
    approved.refresh_from_db()
    assert approved.status == ReturnStatus.APPROVED


@pytest.mark.django_db
def test_customer_cannot_cancel_after_the_goods_arrived(api, admin, approved) -> None:
    inspect(admin, approved, accepted=1, restock=1)
    assert api.post(f"/api/returns/requests/{approved.number}/cancel/").status_code == 400


@pytest.mark.django_db
def test_sold_count_drops_by_the_refunded_units(admin, approved, order) -> None:
    product = order.items.get().product
    Product.objects.filter(pk=product.pk).update(sold_count=10)
    inspect(admin, approved, accepted=3, restock=3)
    act(admin, approved, "refund", {"reference": "T"})
    assert Product.objects.get(pk=product.pk).sold_count == 7


@pytest.mark.django_db
def test_customer_never_sees_the_internal_note(api, admin, approved) -> None:
    act(admin, approved, "note", {"admin_note": "مشتری پرتکرار"}, method="patch")
    mine = api.get(f"/api/returns/requests/{approved.number}/").json()["data"]
    assert "admin_note" not in mine and "restocked_quantity" not in mine["items"][0]
    assert admin.get(f"/api/admin/returns/requests/{approved.pk}/").json()["data"]["admin_note"] == "مشتری پرتکرار"


@pytest.mark.django_db
def test_approved_request_shows_instructions_to_the_customer(api, admin, approved) -> None:
    ReturnPolicy.objects.update_or_create(defaults={"instructions": "به انبار مرکزی ارسال کنید"})
    assert api.get(f"/api/returns/requests/{approved.number}/").json()["data"]["instructions"] == "به انبار مرکزی ارسال کنید"


@pytest.mark.django_db
def test_admin_endpoints_need_permission(api, approved) -> None:
    assert api.get("/api/admin/returns/requests/").status_code == 403
    assert api.post(f"/api/admin/returns/requests/{approved.pk}/approve/").status_code == 403
    assert APIClient().get("/api/admin/returns/policy/").status_code in (401, 403)


@pytest.mark.django_db
def test_admin_can_filter_and_search_the_queue(admin, approved) -> None:
    listing = admin.get("/api/admin/returns/requests/", {"status": "approved", "search": approved.order.number}).json()["data"]
    assert [r["number"] for r in listing["results"]] == [approved.number]
    assert admin.get("/api/admin/returns/requests/", {"status": "refunded"}).json()["data"]["results"] == []


@pytest.mark.django_db
def test_admin_edits_policy_and_reasons(admin) -> None:
    saved = admin.put("/api/admin/returns/policy/", {"is_enabled": True, "window_days": 14, "refund_shipping_on_store_fault": False, "terms": "t", "instructions": "i"}, format="json")
    assert saved.json()["data"]["window_days"] == 14
    assert admin.put("/api/admin/returns/policy/", {"is_enabled": True, "window_days": 0, "refund_shipping_on_store_fault": True, "terms": "", "instructions": ""}, format="json").status_code == 400
    created = admin.post("/api/admin/returns/reasons/", {"title": "دلیل تازه", "fault": "store", "requires_photo": True, "is_active": True, "sort_order": 1}, format="json")
    assert created.status_code == 201
    assert admin.delete(f"/api/admin/returns/reasons/{created.json()['data']['id']}/").status_code in (200, 204)


@pytest.mark.django_db
def test_stranger_cannot_touch_someone_elses_request(approved) -> None:
    other = APIClient()
    other.force_authenticate(User.objects.create(username="09160000000", mobile="09160000000"))
    assert other.post(f"/api/returns/requests/{approved.number}/cancel/").status_code == 404


@pytest.mark.django_db
def test_return_is_refunded_through_digipay_without_a_manual_reference(admin, approved, order) -> None:
    from unittest.mock import patch

    from apps.payments.models import GatewayKind, Payment, PaymentGateway, PaymentStatus

    gateway = PaymentGateway.objects.create(kind=GatewayKind.DIGIPAY, title="d")
    Payment.objects.create(order=order, gateway=gateway, amount=order.total, status=PaymentStatus.PAID, ref_id="TRK", purchase_type=5)
    inspect(admin, approved, accepted=3, restock=3)
    with patch("apps.payments.services.refund.DigipayGateway.refund", return_value="R77") as refund:
        done = act(admin, approved, "refund", {})
    assert done.status_code == 200 and refund.call_args.args[2] == 246_000
    approved.refresh_from_db()
    assert approved.refund_reference == "R77"


@pytest.mark.django_db
def test_manual_refund_still_needs_a_reference_when_not_paid_through_digipay(admin, approved) -> None:
    inspect(admin, approved, accepted=3, restock=3)
    assert act(admin, approved, "refund", {}).status_code == 400
