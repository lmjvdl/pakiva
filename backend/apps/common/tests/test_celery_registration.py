from importlib import import_module
from pathlib import Path

from django.conf import settings

from config.celery import app


def test_all_project_tasks_are_registered_for_workers() -> None:
    """Workers import exactly `app.conf.imports`; a task module missing there is silently never registered."""
    for module in app.conf.imports:
        import_module(module)
    for name in (
        "celery_tasks.sms.send_sms",
        "celery_tasks.orders.expire_pending_orders",
        "celery_tasks.marketplace.push_product",
    ):
        assert name in app.tasks, name


def test_no_task_module_is_left_out_of_the_worker_imports() -> None:
    """Compares names only: tasks another test already imported would hide a missing module."""
    modules = {f"celery_tasks.{path.stem}" for path in (Path(settings.BASE_DIR) / "celery_tasks").glob("*.py") if path.stem != "__init__"}
    assert modules == set(app.conf.imports)
    assert {entry["task"].rsplit(".", 1)[0] for entry in settings.CELERY_BEAT_SCHEDULE.values()} <= modules
