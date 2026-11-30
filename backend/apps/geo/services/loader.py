import json
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


def _read(name: str) -> list[dict[str, Any]]:
    return json.loads((DATA_DIR / f"{name}.json").read_text(encoding="utf-8"))


def _upsert(model: Any, rows: list[Any], fields: list[str]) -> None:
    model.objects.bulk_create(rows, batch_size=500, update_conflicts=True, unique_fields=["code"], update_fields=fields)


def load_divisions(province_model: Any, county_model: Any, city_model: Any) -> None:
    """Idempotently upsert the bundled official divisions by code.

    Models are passed in so data migrations can use historical models.
    """
    _upsert(
        province_model,
        [province_model(code=r["code"], name=r["name"], slug=r["slug"], tel_prefix=r["tel_prefix"]) for r in _read("provinces")],
        ["name", "slug", "tel_prefix"],
    )
    provinces = dict(province_model.objects.values_list("code", "pk"))
    _upsert(
        county_model,
        [county_model(code=r["code"], name=r["name"], province_id=provinces[r["province"]]) for r in _read("counties")],
        ["name", "province"],
    )
    counties = dict(county_model.objects.values_list("code", "pk"))
    _upsert(
        city_model,
        [
            city_model(code=r["code"], name=r["name"], slug=r["slug"], province_id=provinces[r["province"]], county_id=counties[r["county"]])
            for r in _read("cities")
        ],
        ["name", "slug", "province", "county"],
    )
