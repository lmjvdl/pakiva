from celery import shared_task


@shared_task(name="celery_tasks.accounts.flush_expired_tokens")
def flush_expired_tokens() -> None:
    """Drop expired refresh tokens from the blacklist tables."""
    from django.core.management import call_command

    call_command("flushexpiredtokens")
