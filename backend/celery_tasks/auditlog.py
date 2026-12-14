from celery import shared_task


@shared_task(name="celery_tasks.auditlog.prune_admin_actions")
def prune_admin_actions() -> int:
    """Drop admin audit rows older than the retention window."""
    from apps.auditlog.services.record import prune_old

    return prune_old()
