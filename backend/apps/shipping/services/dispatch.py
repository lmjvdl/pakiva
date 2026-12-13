from django.db import transaction

from apps.orders.models import Order


def schedule_parcel_registration(order: Order) -> None:
    """Queue carrier registration once the paid order's transaction commits."""
    if order.shipping_provider_ref_id is None or order.shipping_is_pickup:
        return
    from celery_tasks.shipping import register_parcel

    transaction.on_commit(lambda: register_parcel.delay(order.pk))
