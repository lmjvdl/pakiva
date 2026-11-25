from apps.sms.models import SmsProvider


def active_provider() -> SmsProvider | None:
    """The default active provider, else any active one, else None."""
    queryset = SmsProvider.objects.filter(is_active=True)
    return queryset.filter(is_default=True).first() or queryset.first()
