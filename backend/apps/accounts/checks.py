from django.conf import settings
from django.core.checks import Warning, register


@register(deploy=True)
def fake_otp_in_production(app_configs, **kwargs):
    """Warn loudly when the test-only OTP mode is on in a non-debug deployment."""
    if settings.OTP_FAKE_MODE and not settings.DEBUG:
        return [Warning(
            "OTP_FAKE_MODE is enabled: anyone can log in as any mobile number with the fixed code.",
            hint="Set OTP_FAKE_MODE=false before exposing this deployment to real users.",
            id="accounts.W001",
        )]
    return []
