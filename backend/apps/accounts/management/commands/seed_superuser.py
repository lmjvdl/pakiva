from django.core.management.base import BaseCommand
from django.conf import settings

from apps.accounts.services.superuser import ensure_superuser


class Command(BaseCommand):
    """Create the initial superuser from env (SUPERUSER_USERNAME / SUPERUSER_PASSWORD)."""

    help = "Create the initial superuser if it does not exist."

    def handle(self, *args, **options) -> None:
        created = ensure_superuser(settings.SEED_SUPERUSER_USERNAME, settings.SEED_SUPERUSER_PASSWORD)
        self.stdout.write("created" if created else "already exists")
