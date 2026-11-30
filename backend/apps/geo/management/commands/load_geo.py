from django.core.management.base import BaseCommand

from apps.geo.models import City, County, Province
from apps.geo.services.loader import load_divisions


class Command(BaseCommand):
    """Refresh provinces, counties and cities from the bundled official dataset."""

    help = "Upsert Iranian provinces, counties and cities (safe to re-run)."

    def handle(self, *args, **options) -> None:
        load_divisions(Province, County, City)
        self.stdout.write(self.style.SUCCESS(f"{Province.objects.count()} provinces, {City.objects.count()} cities"))
