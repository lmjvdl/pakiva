from django.core.management.base import BaseCommand, CommandError, CommandParser

from apps.accounts.services.staff import create_staff
from apps.common.exceptions import DomainError


class Command(BaseCommand):
    """Create a panel account that holds one role. The password is set apart, with `changepassword <username>`."""

    help = "Create (or give a role to) a staff account; then set its password with `manage.py changepassword <username>`."

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("username")
        parser.add_argument("--role", required=True, help="Role slug, e.g. seller or shop-owner")
        parser.add_argument("--first-name", default="")
        parser.add_argument("--last-name", default="")

    def handle(self, *args, **options) -> None:
        try:
            user, created = create_staff(options["username"], options["role"], options["first_name"], options["last_name"])
        except DomainError as error:
            raise CommandError(str(error)) from error
        state = "created" if created else "updated"
        self.stdout.write(f"{state}: {user.username} ({options['role']}), password set: {user.has_usable_password()}")
