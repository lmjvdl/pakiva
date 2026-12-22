"""Celery application factory."""
import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.dev")

app = Celery("homeplus")
app.config_from_object("django.conf:settings", namespace="CELERY")
# Task modules live directly in the celery_tasks package (not in per-app tasks.py files).
app.conf.imports = ("celery_tasks.sms", "celery_tasks.orders", "celery_tasks.marketplace", "celery_tasks.shipping", "celery_tasks.notifications", "celery_tasks.accounts", "celery_tasks.auditlog", "celery_tasks.payments")
