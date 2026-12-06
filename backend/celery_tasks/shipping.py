from celery import shared_task

from apps.shipping.services.postex import PostexError

REGISTER_RETRY_DELAYS = (60, 300, 1800)


@shared_task(name="celery_tasks.shipping.register_parcel", bind=True, max_retries=len(REGISTER_RETRY_DELAYS))
def register_parcel(self, order_id: int) -> None:
    """Register a paid order's parcel at the carrier, retrying with backoff."""
    from apps.shipping.services.shipment import register_order_parcel

    try:
        register_order_parcel(order_id)
    except PostexError as error:
        if self.request.retries >= self.max_retries:
            raise
        raise self.retry(exc=error, countdown=REGISTER_RETRY_DELAYS[self.request.retries])


@shared_task(name="celery_tasks.shipping.sync_parcels")
def sync_parcels(parcel_nos: list[int] | None = None) -> int:
    """Pull carrier statuses for the given parcels, or every unfinished one."""
    from apps.shipping.services.shipment import sync_shipments

    return sync_shipments(parcel_nos)
