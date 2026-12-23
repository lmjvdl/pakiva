from dataclasses import dataclass

from django.db import transaction
from django.db.models import F, Sum
from django.utils import timezone

from apps.accounting.posting.returns import post_return_refunded
from apps.accounts.models import User
from apps.catalog.models import Product
from apps.common.exceptions import DomainError
from apps.inventory.models import MovementKind
from apps.inventory.services.stock import change_stock, is_existing_unit
from apps.orders.models import Order, OrderItem
from apps.payments.services.refund import refund_order_payment, refundable_payment
from apps.returns import messages
from apps.returns.models import ReturnFault, ReturnItem, ReturnPolicy, ReturnRequest, ReturnStatus
from apps.returns.services.events import notify_customer, record_status
from apps.returns.validators.iban import is_valid_iban, normalize_iban

CUSTOMER_EDITABLE = (ReturnStatus.REQUESTED, ReturnStatus.APPROVED, ReturnStatus.RECEIVED)
CUSTOMER_CANCELLABLE = (ReturnStatus.REQUESTED, ReturnStatus.APPROVED)


@dataclass(frozen=True)
class Inspection:
    """Staff verdict on one returned line."""

    item_id: int
    accepted_quantity: int
    restock_quantity: int
    note: str = ""


def _locked(request: ReturnRequest) -> ReturnRequest:
    return ReturnRequest.objects.select_for_update().select_related("order", "user").get(pk=request.pk)


def _require_status(request: ReturnRequest, *allowed: str) -> None:
    if request.status not in allowed:
        raise DomainError(messages.TRANSITION_INVALID)


def _set_status(request: ReturnRequest, status: str, **fields: object) -> None:
    request.status = status
    for name, value in fields.items():
        setattr(request, name, value)
    request.save()
    record_status(request)


@transaction.atomic
def approve(request: ReturnRequest, response: str = "") -> ReturnRequest:
    request = _locked(request)
    _require_status(request, ReturnStatus.REQUESTED)
    _set_status(request, ReturnStatus.APPROVED, admin_response=response, decided_at=timezone.now())
    notify_customer("return_approved", request)
    return request


@transaction.atomic
def reject(request: ReturnRequest, response: str) -> ReturnRequest:
    """Refuse a request that has not been received yet; the customer sees the reason."""
    request = _locked(request)
    _require_status(request, ReturnStatus.REQUESTED, ReturnStatus.APPROVED)
    if not response.strip():
        raise DomainError(messages.RESPONSE_REQUIRED)
    _set_status(request, ReturnStatus.REJECTED, admin_response=response, decided_at=timezone.now())
    notify_customer("return_rejected", request)
    return request


@transaction.atomic
def cancel_by_customer(request: ReturnRequest) -> ReturnRequest:
    request = _locked(request)
    if request.status not in CUSTOMER_CANCELLABLE:
        raise DomainError(messages.REQUEST_NOT_CANCELLABLE)
    _set_status(request, ReturnStatus.CANCELLED)
    return request


@transaction.atomic
def update_customer_details(request: ReturnRequest, *, tracking_code: str | None, refund_iban: str | None, refund_holder: str | None) -> ReturnRequest:
    """The customer fills in the return parcel's tracking code and where the refund should go."""
    request = _locked(request)
    if request.status not in CUSTOMER_EDITABLE:
        raise DomainError(messages.REQUEST_NOT_EDITABLE)
    if tracking_code is not None:
        request.return_tracking_code = tracking_code
    if refund_iban is not None:
        iban = normalize_iban(refund_iban)
        if iban and not is_valid_iban(iban):
            raise DomainError(messages.IBAN_INVALID)
        request.refund_iban = iban
    if refund_holder is not None:
        request.refund_holder = refund_holder
    request.save()
    return request


def _restock(item: ReturnItem, quantity: int, request: ReturnRequest, actor: User | None) -> int:
    """Put units back into stock; a line whose product or variant no longer exists cannot be restocked."""
    order_item = item.order_item
    if not quantity or order_item is None or not is_existing_unit(order_item.product_id, order_item.variant_id, order_item.variant_label):
        return 0
    change_stock(
        product_id=order_item.product_id, variant_id=order_item.variant_id, delta=quantity, kind=MovementKind.RETURN, actor=actor,
        reference=request.order.number, note=f"مرجوعی {request.number}",
    )
    return quantity


def _covers_whole_order_by_store_fault(request: ReturnRequest, accepted: dict[int, int]) -> bool:
    """True when this request returns every unit of the order, all for reasons that are the store's fault."""
    if any(row.reason_fault != ReturnFault.STORE for row in request.items.all()):
        return False
    if ReturnRequest.objects.filter(order=request.order, shipping_refund__gt=0).exclude(pk=request.pk).exists():
        return False
    already = dict(
        ReturnItem.objects.filter(request__order=request.order, request__status__in=(ReturnStatus.RECEIVED, ReturnStatus.REFUNDED))
        .exclude(request=request).order_by().values_list("order_item_id").annotate(total=Sum("accepted_quantity"))
    )
    return all(
        item.quantity == already.get(item.pk, 0) + accepted.get(item.pk, 0) for item in OrderItem.objects.filter(order=request.order)
    )


@transaction.atomic
def receive(request: ReturnRequest, inspections: list[Inspection], *, response: str = "", actor: User | None = None) -> ReturnRequest:
    """Record the inspection of the returned goods: what is accepted, what goes back to stock, what the refund is."""
    request = _locked(request)
    _require_status(request, ReturnStatus.APPROVED)
    rows = {row.pk: row for row in request.items.select_related("order_item")}
    if {check.item_id for check in inspections} != set(rows) or len(inspections) != len(rows):
        raise DomainError(messages.INSPECTION_INVALID)
    accepted_by_order_item: dict[int, int] = {}
    items_refund = goods_refund = 0
    for check in inspections:
        row = rows[check.item_id]
        if check.accepted_quantity < 0 or check.accepted_quantity > row.quantity:
            raise DomainError(messages.INSPECTION_ACCEPTED_EXCEEDED)
        if check.restock_quantity < 0 or check.restock_quantity > check.accepted_quantity:
            raise DomainError(messages.INSPECTION_RESTOCK_EXCEEDED)
        row.accepted_quantity, row.inspection_note = check.accepted_quantity, check.note
        row.restocked_quantity = _restock(row, check.restock_quantity, request, actor)
        row.save(update_fields=["accepted_quantity", "restocked_quantity", "inspection_note"])
        items_refund += check.accepted_quantity * row.insurance_cost
        goods_refund += check.accepted_quantity * row.unit_price
        if row.order_item_id:
            accepted_by_order_item[row.order_item_id] = check.accepted_quantity
    items_refund += _after_order_discount(request.order, goods_refund)
    now = timezone.now()
    if not any(check.accepted_quantity for check in inspections):
        if not response.strip():
            raise DomainError(messages.RESPONSE_REQUIRED)
        _set_status(request, ReturnStatus.REJECTED, admin_response=response, received_at=now, decided_at=now)
        notify_customer("return_rejected", request)
        return request
    shipping_refund = 0
    order = request.order
    if ReturnPolicy.load().refund_shipping_on_store_fault and not order.shipping_pay_on_delivery and _covers_whole_order_by_store_fault(request, accepted_by_order_item):
        shipping_refund = order.shipping_cost
    _set_status(
        request, ReturnStatus.RECEIVED, items_refund=items_refund, shipping_refund=shipping_refund, refund_amount=items_refund + shipping_refund,
        received_at=now, **({"admin_response": response} if response else {}),
    )
    notify_customer("return_received", request)
    return request


def _after_order_discount(order: Order, goods_amount: int) -> int:
    """Goods value minus its share of the order's discount code, so a refund never exceeds what the customer paid."""
    if not order.discount_amount or not order.items_total:
        return goods_amount
    return goods_amount - goods_amount * order.discount_amount // order.items_total


def _refunded_elsewhere(request: ReturnRequest) -> int:
    total = ReturnRequest.objects.filter(order=request.order, status=ReturnStatus.REFUNDED).exclude(pk=request.pk).aggregate(total=Sum("refund_amount"))["total"]
    return int(total or 0)


@transaction.atomic
def refund(request: ReturnRequest, *, adjustment: int, adjustment_note: str, reference: str) -> ReturnRequest:
    """Finish a received return: freeze the final amount, book the sale as returned and tell the customer."""
    request = _locked(request)
    _require_status(request, ReturnStatus.RECEIVED)
    through_gateway = refundable_payment(request.order) is not None
    if not reference.strip() and not through_gateway:
        raise DomainError(messages.REFUND_REFERENCE_REQUIRED)
    if adjustment and not adjustment_note.strip():
        raise DomainError(messages.REFUND_ADJUSTMENT_NOTE_REQUIRED)
    amount = request.items_refund + request.shipping_refund + adjustment
    if amount < 0:
        raise DomainError(messages.REFUND_NEGATIVE)
    if amount + _refunded_elsewhere(request) > request.order.total:
        raise DomainError(messages.REFUND_EXCEEDS_ORDER)
    gateway_refund = refund_order_payment(request.order, amount)
    if gateway_refund is not None:
        reference = gateway_refund.tracking_code or gateway_refund.provider_id
    for row in request.items.all():
        if row.order_item_id and row.accepted_quantity:
            OrderItem.objects.filter(pk=row.order_item_id).update(
                returned_quantity=F("returned_quantity") + row.accepted_quantity, restocked_quantity=F("restocked_quantity") + row.restocked_quantity,
            )
            if row.order_item and row.order_item.product_id:
                _reduce_sold_count(row.order_item.product_id, row.accepted_quantity)
    _set_status(
        request, ReturnStatus.REFUNDED, adjustment=adjustment, adjustment_note=adjustment_note, refund_amount=amount, refund_reference=reference,
        refunded_at=timezone.now(),
    )
    post_return_refunded(request.pk)
    notify_customer("return_refunded", request, amount=amount)
    return request


def _reduce_sold_count(product_id: int, quantity: int) -> None:
    """Returned units no longer count as sold (never below zero)."""
    product = Product.objects.select_for_update().filter(pk=product_id).first()
    if product is not None:
        Product.objects.filter(pk=product_id).update(sold_count=max(product.sold_count - quantity, 0))


@transaction.atomic
def save_admin_note(request: ReturnRequest, note: str) -> ReturnRequest:
    request.admin_note = note
    request.save(update_fields=["admin_note", "updated_at"])
    return request
