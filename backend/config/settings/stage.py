"""Staging settings: production-like with relaxed HSTS."""
from .prod import *  # noqa: F403

SECURE_HSTS_SECONDS = 3600
