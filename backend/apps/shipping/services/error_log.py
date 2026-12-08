from apps.accounts.models import User
from apps.errorlog.models import ErrorOperation, ErrorSource
from apps.errorlog.services.record import record_error
from apps.orders.models import Order
from apps.shipping.models import ShippingProvider
from apps.shipping.services.failure import Failure
from apps.shipping.services.parcel import Parcel


def log_quote_failure(
    provider: ShippingProvider, failure: Failure, *, user: User | None, city_name: str, items_total: int, parcel: Parcel, fallback_used: bool,
) -> None:
    """Record a failed Postex price quote together with the customer who was checking out."""
    record_error(
        source=ErrorSource.POSTEX, operation=ErrorOperation.QUOTE, reason=failure.reason, detail=failure.detail,
        http_status=failure.http_status, method_title=provider.title, user=user, fallback_used=fallback_used,
        context={
            "destination_city": city_name, "items_total": items_total, "weight_grams": parcel.weight_grams,
            "size_cm": f"{parcel.length_cm}x{parcel.width_cm}x{parcel.height_cm}",
            "courier": f"{provider.courier_code}/{provider.service_type}",
        },
    )


def log_postex_failure(operation: str, failure: Failure, *, order: Order | None = None, parcel_no: int | None = None) -> None:
    """Record a failed Postex call that concerns an existing order or parcel."""
    context = {"parcel_no": parcel_no} if parcel_no else {}
    provider = order.shipping_provider_ref if order else None
    record_error(
        source=ErrorSource.POSTEX, operation=operation, reason=failure.reason, detail=failure.detail, http_status=failure.http_status,
        method_title=provider.title if provider else "", user=order.user if order else None,
        order_number=order.number if order else "", context=context,
    )
