import pytest
from django.core.management import call_command
from django.test import override_settings

from apps.accounts.models import User
from apps.accounts.validators.mobile import validate_iranian_mobile
from django.core.exceptions import ValidationError


@pytest.mark.django_db
@override_settings(SEED_SUPERUSER_USERNAME="admin-test", SEED_SUPERUSER_PASSWORD="pw-test-123")
def test_seed_superuser_is_idempotent() -> None:
    call_command("seed_superuser")
    call_command("seed_superuser")
    user = User.objects.get(username="admin-test")
    assert user.is_superuser and user.is_staff
    assert User.objects.filter(username="admin-test").count() == 1


def test_mobile_validator() -> None:
    validate_iranian_mobile("09123456789")
    with pytest.raises(ValidationError):
        validate_iranian_mobile("12345")
