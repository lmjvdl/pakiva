import logging
from typing import Any

from django.db import IntegrityError, transaction

from apps.orders.models import Order, OrderStatus
from apps.orders.services.status import change_status
from apps.errorlog.models import ErrorOperation
from apps.shipping.models import Shipment, ShippingProviderKind
from apps.shipping.services.error_log import log_postex_failure
from apps.shipping.services.postex import PostexError, postex_register, postex_status

logger = logging.getLogger(__name__)

GROUP_IN_TRANSIT = 3
GROUP_DELIVERED = 4
GROUP_RETURNED = 5
GROUP_CANCELED = 8
FINAL_GROUPS = {GROUP_DELIVERED, GROUP_RETURNED, GROUP_CANCELED}
PARCEL_NO_KEYS = {"parcel_no", "parcelNo", "parcel_number", "parcelNumber"}


def register_order_parcel(order_id: int) -> Shipment | None:
    """Register the paid order's parcel at the carrier (idempotent). Raises PostexError on failure."""
    order = Order.objects.select_related("shipping_provider_ref").get(pk=order_id)
    provider = order.shipping_provider_ref
    if provider is None or provider.kind != ShippingProviderKind.POSTEX or order.status == OrderStatus.CANCELLED:
        return None
    if Shipment.objects.filter(order=order).exists():
        return Shipment.objects.get(order=order)
    try:
        parcel = postex_register(order, provider)
    except PostexError as error:
        log_postex_failure(ErrorOperation.REGISTER, error.failure, order=order)
        raise
    try:
        shipment = Shipment.objects.create(
            order=order, provider=provider, parcel_no=parcel.parcel_no, tracking_number=parcel.tracking_number,
            barcode=parcel.barcode, tracking_url=parcel.tracking_url, carrier_cost=parcel.cost,
        )
    except IntegrityError:
        return Shipment.objects.get(order=order)
    order.tracking_code = parcel.tracking_number
    order.save(update_fields=["tracking_code", "updated_at"])
    return shipment


def _advance_order(order: Order, group: int | None) -> None:
    """Move the order forward from the carrier's status group; never backwards."""
    if group in (GROUP_IN_TRANSIT, GROUP_DELIVERED) and order.status in {OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.PACKING}:
        order = change_status(order, OrderStatus.SHIPPED)
    if group == GROUP_DELIVERED and order.status == OrderStatus.SHIPPED:
        change_status(order, OrderStatus.DELIVERED)


def sync_shipment(shipment_id: int) -> None:
    """Pull the carrier status of one parcel and apply it to the shipment and its order."""
    shipment = Shipment.objects.select_related("order").get(pk=shipment_id)
    status = postex_status(shipment.parcel_no)
    shipment.status_name, shipment.status_group = status.name, status.group
    shipment.is_finished = status.group in FINAL_GROUPS
    shipment.save(update_fields=["status_name", "status_group", "is_finished", "updated_at"])
    _advance_order(shipment.order, status.group)


def sync_shipments(parcel_nos: list[int] | None = None) -> int:
    """Sync the given parcels (or every unfinished one). A failing parcel never blocks the others."""
    queryset = Shipment.objects.filter(is_finished=False).select_related("order__user", "order__shipping_provider_ref")
    if parcel_nos:
        queryset = queryset.filter(parcel_no__in=parcel_nos)
    synced = 0
    for shipment in queryset:
        try:
            sync_shipment(shipment.pk)
            synced += 1
        except PostexError as error:
            logger.warning("Postex status sync failed for shipment %s", shipment.pk, exc_info=True)
            log_postex_failure(ErrorOperation.STATUS, error.failure, order=shipment.order, parcel_no=shipment.parcel_no)
    return synced


def extract_parcel_numbers(payload: Any) -> list[int]:
    """Collect parcel numbers from an arbitrary webhook body; the body is only a hint, never trusted data."""
    found: list[int] = []
    if isinstance(payload, dict):
        for key, value in payload.items():
            if key in PARCEL_NO_KEYS and str(value).isdigit():
                found.append(int(value))
            else:
                found.extend(extract_parcel_numbers(value))
    elif isinstance(payload, list):
        for value in payload:
            found.extend(extract_parcel_numbers(value))
    return found
