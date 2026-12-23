import secrets
from dataclasses import dataclass

from django.core.files.uploadedfile import UploadedFile
from django.db import transaction
from django.db.models import Prefetch

from apps.accounts.models import User
from apps.common.exceptions import DomainError
from apps.common.realtime import publish_event
from apps.orders.models import Order, OrderItem
from apps.returns import messages
from apps.returns.models import ReturnItem, ReturnPhoto, ReturnPolicy, ReturnReason, ReturnRequest
from apps.returns.selectors.eligibility import order_return_state
from apps.returns.services.events import notify_customer, record_status
from apps.returns.validators.photos import validate_photos


@dataclass(frozen=True)
class RequestedLine:
    """One line of a new request as the customer sent it."""

    order_item_id: int
    quantity: int
    reason_id: int
    note: str = ""


def _new_number() -> str:
    while True:
        number = f"RT{secrets.randbelow(10**8):08d}"
        if not ReturnRequest.objects.filter(number=number).exists():
            return number


def _locked_order(user: User, order_number: str) -> Order:
    """The caller's own order, locked and with the prefetches the eligibility check reads."""
    items = Prefetch("items", queryset=OrderItem.objects.prefetch_related("return_items__request"))
    order = Order.objects.select_for_update().filter(user=user, number=order_number).first()
    if order is None:
        raise DomainError(messages.ORDER_NOT_FOUND, 404)
    return Order.objects.prefetch_related(items, "events").get(pk=order.pk)


def _resolve_lines(order: Order, lines: list[RequestedLine], remaining: dict[int, int]) -> list[tuple[OrderItem, RequestedLine, ReturnReason]]:
    if not lines:
        raise DomainError(messages.ITEMS_REQUIRED)
    if len({line.order_item_id for line in lines}) != len(lines):
        raise DomainError(messages.ITEM_DUPLICATE)
    items = {item.pk: item for item in order.items.all()}
    reasons = ReturnReason.objects.in_bulk([line.reason_id for line in lines])
    resolved = []
    for line in lines:
        item, reason = items.get(line.order_item_id), reasons.get(line.reason_id)
        if item is None:
            raise DomainError(messages.ITEM_NOT_IN_ORDER)
        if reason is None or not reason.is_active:
            raise DomainError(messages.REASON_INVALID)
        if not item.is_returnable:
            raise DomainError(messages.ITEM_NOT_RETURNABLE.format(title=item.title))
        if line.quantity < 1 or line.quantity > remaining[item.pk]:
            raise DomainError(messages.ITEM_QUANTITY_EXCEEDED.format(title=item.title, remaining=remaining[item.pk]))
        resolved.append((item, line, reason))
    return resolved


@transaction.atomic
def create_return(
    user: User, order_number: str, lines: list[RequestedLine], *, note: str, refund_iban: str, refund_holder: str, photos: list[UploadedFile],
) -> ReturnRequest:
    """Open a return request for lines of the caller's delivered order, inside the policy window."""
    order = _locked_order(user, order_number)
    state = order_return_state(order, ReturnPolicy.load())
    if not state.eligible:
        raise DomainError(state.message)
    resolved = _resolve_lines(order, lines, state.remaining)
    validate_photos(photos)
    needing_photo = next((reason for _, _, reason in resolved if reason.requires_photo), None)
    if needing_photo and not photos:
        raise DomainError(messages.PHOTO_REQUIRED.format(reason=needing_photo.title))
    request = ReturnRequest.objects.create(
        number=_new_number(), order=order, user=user, customer_note=note, refund_iban=refund_iban, refund_holder=refund_holder,
    )
    record_status(request)
    ReturnItem.objects.bulk_create([
        ReturnItem(
            request=request, order_item=item, title=item.title, sku=item.sku, option_name=item.option_name, color_name=item.color_name, quantity=line.quantity,
            unit_price=item.unit_price, insurance_cost=item.insurance_cost, reason=reason, reason_title=reason.title, reason_fault=reason.fault, note=line.note,
        )
        for item, line, reason in resolved
    ])
    for file in photos:
        ReturnPhoto.objects.create(request=request, file=file, original_name=(file.name or "photo")[:200], size=file.size)
    notify_customer("return_requested", request)
    transaction.on_commit(lambda: publish_event("pending_returns", f"درخواست مرجوعی {request.number} برای سفارش {order.number} ثبت شد."))
    return request
