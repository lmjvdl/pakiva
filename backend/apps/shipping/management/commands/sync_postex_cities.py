from django.core.management.base import BaseCommand

from apps.shipping.services.postex_cities import sync_postex_cities


class Command(BaseCommand):
    """Refresh the city id mapping used when quoting and registering Postex parcels."""

    help = "Map our cities to Postex city ids by name (safe to re-run; uses public Postex endpoints)."

    def handle(self, *args, **options) -> None:
        result = sync_postex_cities()
        self.stdout.write(self.style.SUCCESS(f"{result.matched} cities mapped, {len(result.unmatched)} unmatched"))
        for name in result.unmatched[:50]:
            self.stdout.write(f"  unmatched: {name}")
