"""The brand DSP is written in English letters everywhere; its Persian spellings are turned into them."""
import json
import re
from typing import Any

from django.db import models

NAME = "DSP"
_GAP = r"[\s\u200c._-]*"
_PERSIAN = rf"(?<![\u0600-\u06ff])د[یيى]{_GAP}[اآ]س{_GAP}پ[یيى](?![\u0600-\u06ff])"
# "Persian (DSP)" and "DSP (Persian)" become one name instead of a repeated one.
_SPELLING = re.compile(rf"{_PERSIAN}(?:\s*\(\s*{NAME}\s*\))?|{NAME}\s*\(\s*{_PERSIAN}\s*\)", re.I)


def with_dsp(text: str) -> str:
    return _SPELLING.sub(NAME, text)


def _rewritten(value: Any) -> Any:
    if isinstance(value, str):
        return with_dsp(value)
    return json.loads(with_dsp(json.dumps(value, ensure_ascii=False)))


def rename_dsp(model: Any) -> int:
    """Rewrite the name in every free-text column of a model (also a historical one); returns how many rows changed."""
    names = [
        field.name for field in model._meta.concrete_fields
        if isinstance(field, (models.CharField, models.TextField, models.JSONField)) and not isinstance(field, models.SlugField) and not field.choices
    ]
    changed = 0
    for row in model.objects.values("pk", *names).iterator():
        fresh = {name: _rewritten(row[name]) for name in names if row[name]}
        updates = {name: value for name, value in fresh.items() if value != row[name]}
        if updates:
            model.objects.filter(pk=row["pk"]).update(**updates)
            changed += 1
    return changed
