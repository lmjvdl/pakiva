from django.apps import AppConfig


class AuditLogConfig(AppConfig):
    """Who changed what in the admin panel: one row per write request to the admin API."""

    name = "apps.auditlog"
