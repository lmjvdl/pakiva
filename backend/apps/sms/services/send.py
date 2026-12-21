import re
from typing import Any

from django.core.cache import cache

from apps.sms.models import SmsAdminRecipient, SmsLog, SmsProviderKind, SmsTemplate
from apps.sms.selectors.provider import active_provider
from apps.sms.services.backends import SmsSendError, build_backend

PLACEHOLDER = re.compile(r"\{(\w+)\}")
ADMIN_ALERT_QUIET_SECONDS = 600


def send_message(mobile: str, text: str, *, pattern_code: str = "", params: dict[str, str] | None = None, template_key: str = "") -> bool:
    """Send via the active provider and always write a log row."""
    provider = active_provider()
    try:
        response = build_backend(provider).send(mobile, text, pattern_code=pattern_code, params=params)
        success = True
    except (SmsSendError, OSError) as error:
        response, success = str(error), False
    SmsLog.objects.create(
        mobile=mobile, text=text, provider=provider.title if provider else "console", success=success, response=response,
        template_key=template_key, provider_kind=provider.kind if provider else SmsProviderKind.CONSOLE, pattern_code=pattern_code,
    )
    return success


def send_message_async(mobile: str, text: str, *, pattern_code: str = "", params: dict[str, str] | None = None, template_key: str = "") -> None:
    """Queue an SMS on Celery (runs inline when CELERY_TASK_ALWAYS_EAGER)."""
    from celery_tasks.sms import send_sms_task

    send_sms_task.delay(mobile, text, pattern_code, params or {}, template_key)


class _SafeDict(dict):
    def __missing__(self, key: str) -> str:
        return "{" + key + "}"


def placeholders(body: str) -> list[str]:
    """Placeholder names of a template body, in order of first use."""
    return list(dict.fromkeys(PLACEHOLDER.findall(body)))


def provider_pattern_text(body: str) -> str:
    """The body in the provider's pattern syntax (`%name%`), ready to paste into the panel."""
    return PLACEHOLDER.sub(lambda match: f"%{match.group(1)}%", body)


def _active_template(key: str) -> SmsTemplate | None:
    return SmsTemplate.objects.filter(key=key, is_active=True).first()


def render_template(key: str, **context: Any) -> str | None:
    """Render an active template body, or None when absent/disabled."""
    template = _active_template(key)
    return template.body.format_map(_SafeDict(context)) if template else None


def _queue(template: SmsTemplate, mobile: str, context: dict[str, Any]) -> None:
    text = template.body.format_map(_SafeDict(context))
    params = {name: str(context[name]) for name in placeholders(template.body) if name in context}
    send_message_async(mobile, text, pattern_code=template.pattern_code, params=params, template_key=template.key)


def send_template(key: str, mobile: str, **context: Any) -> None:
    """Queue a templated SMS if the template exists and is active."""
    template = _active_template(key)
    if template:
        _queue(template, mobile, context)


def admin_mobiles() -> list[str]:
    return list(SmsAdminRecipient.objects.filter(is_active=True).values_list("mobile", flat=True))


def send_admin_template(key: str, *, quiet_key: str = "", **context: Any) -> None:
    """Queue a templated SMS for every active admin recipient.

    `quiet_key` suppresses repeats of the same alert for a few minutes so a burst of events sends one message.
    """
    template = _active_template(key)
    if template is None:
        return
    if quiet_key and not cache.add(f"smsquiet:{key}:{quiet_key}", 1, ADMIN_ALERT_QUIET_SECONDS):
        return
    for mobile in admin_mobiles():
        _queue(template, mobile, context)
