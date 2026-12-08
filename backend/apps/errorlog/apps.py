from django.apps import AppConfig


class ErrorLogConfig(AppConfig):
    """Failures of external services, kept so admins can see what went wrong, for whom and when."""

    name = "apps.errorlog"
