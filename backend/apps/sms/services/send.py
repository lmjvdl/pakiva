from typing import Any

from apps.sms.models import SmsLog, SmsTemplate
from apps.sms.selectors.provider import active_provider
from apps.sms.services.backends import SmsSendError, build_backend


def send_message(mobile: str, text: str) -> bool:
    """Send via the active provider and always write a log row."""
    provider = active_provider()
    try:
        response = build_backend(provider).send(mobile, text)
        success = True
    except (SmsSendError, OSError) as error:
        response, success = str(error), False
    SmsLog.objects.create(
        mobile=mobile, text=text, provider=provider.title if provider else "console", success=success, response=response
    )
    return success


def send_message_async(mobile: str, text: str) -> None:
    """Queue an SMS on Celery (runs inline when CELERY_TASK_ALWAYS_EAGER)."""
    from celery_tasks.sms import send_sms_task

    send_sms_task.delay(mobile, text)


class _SafeDict(dict):
    def __missing__(self, key: str) -> str:
        return "{" + key + "}"


def render_template(key: str, **context: Any) -> str | None:
    """Render an active template body, or None when absent/disabled."""
    template = SmsTemplate.objects.filter(key=key, is_active=True).first()
    return template.body.format_map(_SafeDict(context)) if template else None


def send_template(key: str, mobile: str, **context: Any) -> None:
    """Queue a templated SMS if the template exists and is active."""
    text = render_template(key, **context)
    if text:
        send_message_async(mobile, text)
