from django.apps import AppConfig


class AccountsConfig(AppConfig):
    """Users, authentication and addresses."""

    name = "apps.accounts"

    def ready(self) -> None:
        from apps.accounts import checks, signals  # noqa: F401
