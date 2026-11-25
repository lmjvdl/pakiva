from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel
from apps.permissions.models import Permission


class Role(TimeStampedModel):
    """A named set of permissions (e.g. support, content editor)."""

    slug = models.SlugField(max_length=50, unique=True)
    title = models.CharField(max_length=100)
    permissions = models.ManyToManyField(Permission, blank=True, related_name="roles")

    def __str__(self) -> str:
        return self.title


class UserRole(TimeStampedModel):
    """Assignment of a role to a user."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="user_roles")
    role = models.ForeignKey(Role, on_delete=models.CASCADE, related_name="user_roles")

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "role"], name="uniq_user_role")]
