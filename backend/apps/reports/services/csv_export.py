import csv
from typing import Any, Iterable

from django.http import HttpResponse


def csv_response(filename: str, columns: list[dict[str, str]], rows: Iterable[dict[str, Any]]) -> HttpResponse:
    """UTF-8 (with BOM so Excel shows Persian correctly) CSV download. Cells that could be formulas are neutralized."""
    response = HttpResponse(content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = f'attachment; filename="{filename}.csv"'
    response.write("﻿")
    writer = csv.writer(response)
    writer.writerow([column["label"] for column in columns])
    for row in rows:
        writer.writerow([_safe(row.get(column["key"], "")) for column in columns])
    return response


def _safe(value: Any) -> Any:
    if isinstance(value, str) and value[:1] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + value
    return value
