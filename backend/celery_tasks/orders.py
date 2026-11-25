from celery import shared_task


@shared_task(name="celery_tasks.orders.expire_pending_orders")
def expire_pending_orders() -> int:
    """Cancel unpaid orders older than the configured window and release their stock."""
    from apps.orders.services.status import expire_pending_orders as run

    return run()
