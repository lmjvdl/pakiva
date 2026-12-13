from collections.abc import Iterable

from django.db import migrations
from django.db.models import F

from apps.common.money import RIALS_PER_TOMAN


def convert_money(specs: Iterable[tuple[str, str, tuple[str, ...]]], *, factor: int, divide: bool):
    """RunPython callback that rescales integer money columns: (app_label, model_name, field_names)."""
    def run(apps, schema_editor) -> None:
        for app_label, model_name, fields in specs:
            model = apps.get_model(app_label, model_name)
            for field in fields:
                model.objects.update(**{field: F(field) / factor if divide else F(field) * factor})
    return run


def rial_to_toman(specs: Iterable[tuple[str, str, tuple[str, ...]]]) -> migrations.RunPython:
    """Data migration step turning stored Rial amounts into Toman (and back when reversed)."""
    specs = tuple(specs)
    return migrations.RunPython(
        convert_money(specs, factor=RIALS_PER_TOMAN, divide=True),
        convert_money(specs, factor=RIALS_PER_TOMAN, divide=False),
    )
