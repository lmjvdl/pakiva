from celery import shared_task


@shared_task(name="celery_tasks.sms.send_sms")
def send_sms_task(mobile: str, text: str) -> None:
    """Send an SMS through the active provider and log the outcome."""
    from apps.sms.services.send import send_message

    send_message(mobile, text)
