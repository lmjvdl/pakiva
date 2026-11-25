from django.contrib.auth.models import AbstractUser
from django.db import models

from apps.accounts.managers import UserManager
from apps.accounts.validators.mobile import validate_iranian_mobile


class User(AbstractUser):
    """Custom user; customers sign in by mobile, the superuser by username."""

    mobile = models.CharField(max_length=11, unique=True, null=True, blank=True, validators=[validate_iranian_mobile])

    objects = UserManager()

    class Meta:
        db_table = "accounts_user"
