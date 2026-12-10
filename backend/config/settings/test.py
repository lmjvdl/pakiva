"""Test settings. Set TEST_DATABASE_URL to run the suite against PostgreSQL."""
import os

from .dev import *  # noqa: F403

OTP_FAKE_MODE = False  # tests opt in explicitly; local .env may enable it
CHANNEL_LAYERS = {"default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}}
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
_database_url = os.environ.get("TEST_DATABASE_URL")
if _database_url:
    import environ

    DATABASES = {"default": environ.Env.db_url_config(_database_url)}
else:
    DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}}
