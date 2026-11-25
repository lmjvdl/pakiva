from importlib import import_module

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
