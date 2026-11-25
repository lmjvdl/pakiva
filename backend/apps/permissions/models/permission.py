from django.db import models


class Permission(models.Model):
    """A permission codename declared by an app, e.g. 'accounts.user.view'."""

    codename = models.CharField(max_length=100, unique=True)
    app_label = models.CharField(max_length=50, db_index=True)
    description = models.CharField(max_length=200, blank=True)

    class Meta:
        ordering = ("codename",)

    def __str__(self) -> str:
        return self.codename
