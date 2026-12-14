from django.conf import settings
from django.db import models


class AdminAction(models.Model):
    """One write request (create, update, delete, action) sent to the admin API. Request bodies are never stored."""

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    user_label = models.CharField(max_length=150, blank=True, help_text="Username snapshot, kept after the user is deleted.")
    method = models.CharField(max_length=10, db_index=True)
    path = models.CharField(max_length=500)
    status_code = models.PositiveSmallIntegerField()
    ip = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=300, blank=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self) -> str:
        return f"{self.user_label} {self.method} {self.path} {self.status_code}"
