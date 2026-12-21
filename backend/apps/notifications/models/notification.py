from django.conf import settings
from django.db import models


class NotificationSeverity(models.TextChoices):
    INFO = "info", "اطلاع"
    SUCCESS = "success", "موفق"
    WARNING = "warning", "هشدار"
    DANGER = "danger", "خطر"


class NotificationCategory(models.TextChoices):
    ORDERS = "orders", "سفارش‌ها"
    SUPPORT = "support", "پشتیبانی"
    COMMUNITY = "community", "تعامل با مشتریان"
    INVENTORY = "inventory", "موجودی"
    SYSTEM = "system", "سیستم"


class AdminNotification(models.Model):
    """One live event shown to every staff member; read state lives in `AdminNotificationRead`."""

    key = models.CharField(max_length=40)
    category = models.CharField(max_length=20, choices=NotificationCategory.choices, db_index=True)
    severity = models.CharField(max_length=10, choices=NotificationSeverity.choices, default=NotificationSeverity.INFO)
    title = models.CharField(max_length=120)
    message = models.CharField(max_length=300)
    url = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ("-created_at", "-id")


class AdminNotificationRead(models.Model):
    """A staff member has read a notification."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+")
    notification = models.ForeignKey(AdminNotification, on_delete=models.CASCADE, related_name="reads")
    read_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=("user", "notification"), name="uniq_notification_read")]
