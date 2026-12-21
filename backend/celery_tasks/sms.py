from celery import shared_task


@shared_task(name="celery_tasks.sms.send_sms")
def send_sms_task(mobile: str, text: str, pattern_code: str = "", params: dict[str, str] | None = None, template_key: str = "") -> None:
    """Send an SMS through the active provider and log the outcome."""
    from apps.sms.services.send import send_message

    send_message(mobile, text, pattern_code=pattern_code, params=params, template_key=template_key)
