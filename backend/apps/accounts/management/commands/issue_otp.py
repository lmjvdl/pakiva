import secrets

from django.conf import settings
from django.core.cache import cache
from django.core.management.base import BaseCommand, CommandError

from django.core.exceptions import ValidationError

from apps.accounts.services.otp import _digest
from apps.accounts.validators.mobile import validate_iranian_mobile


class Command(BaseCommand):
    """Issue a one-off OTP for a single mobile number without opening OTP_FAKE_MODE to everyone.

    Writes the same cache keys /api/accounts/otp/verify/ reads, with the normal TTL, so it expires
    and is single-use exactly like a real SMS code. Intended for scoped manual testing only.
    """

    help = "Issue a one-time OTP code for one mobile number (manual testing; not a production login bypass)."

    def add_arguments(self, parser) -> None:
        parser.add_argument("mobile")
        parser.add_argument("--code")

    def handle(self, *args, **options) -> None:
        mobile = options["mobile"]
        try:
            validate_iranian_mobile(mobile)
        except ValidationError as error:
            raise CommandError(str(error)) from error
        code = options["code"] or "".join(secrets.choice("0123456789") for _ in range(settings.OTP_LENGTH))
        cache.set(f"otp:code:{mobile}", _digest(mobile, code), settings.OTP_TTL_SECONDS)
        cache.set(f"otp:attempts:{mobile}", 0, settings.OTP_TTL_SECONDS)
        self.stdout.write(self.style.SUCCESS(f"OTP for {mobile}: {code} (valid {settings.OTP_TTL_SECONDS}s)"))
