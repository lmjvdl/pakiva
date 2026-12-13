from celery import shared_task


@shared_task(name="celery_tasks.notifications.prune_notifications")
def prune_notifications() -> int:
    """Drop admin notifications older than the retention window."""
    from apps.notifications.services.notifications import prune_old

    return prune_old()
