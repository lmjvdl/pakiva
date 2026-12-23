"""Moves the "specs at a glance" table out of product descriptions into structured attributes (used by a data migration)."""
import re
from dataclasses import dataclass
from html import unescape
from typing import Any

from django.utils.text import slugify

_SECTION = re.compile(r"<h(?P<level>[1-6])[^>]*>(?:(?!</h).)*مشخصات در یک نگاه(?:(?!</h).)*</h(?P=level)>\s*<table[^>]*>(?P<table>.*?)</table>", re.S)
_ROW = re.compile(r"<tr[^>]*>\s*<th[^>]*>(.*?)</th>\s*<td[^>]*>(.*?)</td>\s*</tr>", re.S)
_TAG = re.compile(r"<[^>]+>")
_NUMBER = re.compile(r"^(\d+(?:\.\d+)?)\s*(.*)$")
_TRANSLATE = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩٫يك\u200c،×/()", "01234567890123456789.یک      ")
_FILLERS = frozenset({"ی", "تا", "و", "x"})
_YES, _NO = "دارد", "ندارد"

BRAND = "برند"
# Table label -> attributes that may already hold the same fact; the first one is where it belongs when it is missing.
_SAME_FACT: dict[str, tuple[str, ...]] = {
    "سایز": ("سایز تلویزیون",), "سایز تلویزیون": ("حداکثر سایز تلویزیون", "حداقل سایز تلویزیون"), "فرم": ("فرم صفحه",), "نوع": ("نوع براکت",),
    "توان": ("توان مصرفی", "حداقل توان گرمایشی"), "توان موتور": ("توان مصرفی",), "طول سیم": ("طول سیم برق",),
    "متعلقات": ("متعلقات همراه",), "اقلام همراه": ("متعلقات همراه",), "منبع تغذیه": ("نوع تغذیه", "منبع انرژی"), "اتصال‌ها": ("ورودی‌ها",),
    "کنترل": ("نوع کنترل",), "خنک‌کننده": ("نوع خنک‌کننده", "نوع پوشال"), "نوع خنک‌کننده": ("نوع پوشال",), "هوادهی": ("ظرفیت هوادهی",),
    "مخزن": ("ظرفیت مخزن",), "سرعت": ("تعداد سرعت / حالت", "تعداد سرعت"), "ابعاد اعلام‌شده": ("ابعاد",), "برنامه‌ی پخت": ("تعداد برنامه‌ی پخت",),
}
# Labels too general to be filed under the more specific attribute automatically.
_KEEP_LABEL = frozenset({"سایز", "سایز تلویزیون", "نوع", "توان موتور", "خنک‌کننده", "نوع خنک‌کننده", "برنامه‌ی پخت", "سرعت"})
_SLUGS = {
    "رنگ": "color", "مدل": "model", "جنس": "material", "پوشش": "coating", "نوع دسته": "handle-type", "نوع کنترل": "control-type", "ولتاژ": "voltage",
    "نصب": "mounting", "جنس طبقه": "shelf-material", "نوع": "product-type", "ووفر": "woofer", "اتصال‌ها": "connections", "ابعاد جعبه": "box-dimensions",
    "وزن با جعبه": "boxed-weight", "فن": "fan", "سیستم فوم شیر": "milk-frother", "تعداد المنت": "element-count", "عملکرد": "functions",
    "نمای بدنه": "body-finish", "فناوری گرمایش": "heating-technology", "جنس دندانه": "bristle-material", "توان پمپ": "pump-power",
    "خنک‌کننده": "cooling-medium", "برنامه‌ی پخت": "cooking-program",
}
_FILTERABLE = frozenset({"رنگ"})


@dataclass(frozen=True)
class GlanceTable:
    rows: list[tuple[str, str]]
    description: str  # what is left once the section is taken out


def _text(html: str) -> str:
    return " ".join(unescape(_TAG.sub(" ", html)).split())


def _key(name: str) -> str:
    return " ".join(name.translate(_TRANSLATE).split())


def _tokens(value: str) -> set[str]:
    return {token for token in re.split(r"[\s,;]+", value.translate(_TRANSLATE).lower()) if token} - _FILLERS


def read_glance_table(description: str) -> GlanceTable | None:
    """The label/value rows of the section and the description without it; None when there is no table we fully understand."""
    match = _SECTION.search(description)
    if match is None:
        return None
    rows = [(_text(label), _text(value)) for label, value in _ROW.findall(match["table"])]
    if not rows or len(rows) != len(re.findall(r"<tr[\s>]", match["table"])):
        return None
    return GlanceTable([(label, value) for label, value in rows if label and value], description[:match.start()] + description[match.end():])


def _shown(row: Any) -> str:
    """A stored attribute value as the words a customer reads."""
    kind = row.attribute.kind
    if kind == "boolean":
        return _YES if row.value_bool else _NO
    if kind == "number":
        return f"{row.value_number.normalize():f} {row.attribute.unit}" if row.value_number is not None else ""
    return row.option.value if row.option_id else row.value_text


def _typed(attribute: Any, value: str, options: Any) -> dict[str, Any] | None:
    """`value` in the column of the attribute's kind, or None when it does not fit (e.g. another unit)."""
    if attribute.kind == "text":
        return {"value_text": value[:255]}
    if attribute.kind == "choice":
        return {"option": options.get_or_create(attribute=attribute, value=value[:100])[0]}
    if attribute.kind == "boolean":
        return {"value_bool": value == _YES} if value in (_YES, _NO) else None
    number = _NUMBER.match(" ".join(value.translate(_TRANSLATE).split()))
    return {"value_number": number[1]} if number and _tokens(number[2]) == _tokens(attribute.unit) else None


class GlanceMover:
    """Files the rows of glance tables under existing attributes, creating the ones that are missing.

    Works on the model classes it is given, so a migration can pass its historical ones.
    """

    def __init__(self, definitions: Any, options: Any, values: Any) -> None:
        self.definitions, self.options, self.values = definitions, options, values

    def move(self, product: Any) -> bool:
        """Turn the product's glance table into attributes and drop it from the description; False when it has none."""
        table = read_glance_table(product.description)
        if table is None:
            return False
        stored = {_key(row.attribute.name): row for row in self.values.filter(product=product).select_related("attribute", "option")}
        for label, value in table.rows:
            if label == BRAND and product.brand_id:
                continue
            if not self._is_known(label, value, stored):
                self._store(product, label, value, stored)
        product.description = table.description
        product.save(update_fields=["description"])
        return True

    @staticmethod
    def _is_known(label: str, value: str, stored: dict[str, Any]) -> bool:
        """The attribute of that name is already filled in, or the related ones together say the same."""
        if _key(label) in stored:
            return True
        related = [stored[_key(name)] for name in _SAME_FACT.get(label, ()) if _key(name) in stored]
        return bool(related) and _tokens(value) <= set().union(*(_tokens(_shown(row)) for row in related))

    def _store(self, product: Any, label: str, value: str, stored: dict[str, Any]) -> None:
        home = _SAME_FACT.get(label, ())[:1] if label not in _KEEP_LABEL else ()
        for name in (*home, label):
            if _key(name) in stored:
                continue
            for attribute in self._named(name):
                typed = _typed(attribute, value, self.options)
                if typed is not None:
                    return self._save(product, attribute, typed, stored)
        name = home[0] if home and _key(home[0]) not in stored and not self._named(home[0]) else label
        self._save(product, self._create(name), {"value_text": value[:255]}, stored)

    def _named(self, name: str) -> list[Any]:
        return [attribute for attribute in self.definitions.all() if _key(attribute.name) == _key(name)]

    def _create(self, name: str) -> Any:
        base = _SLUGS.get(name) or slugify(name, allow_unicode=True) or "spec"
        slug, number = base, 2
        while self.definitions.filter(slug=slug).exists():
            slug, number = f"{base}-{number}", number + 1
        return self.definitions.create(name=name, slug=slug, kind="text", is_filterable=name in _FILTERABLE)

    def _save(self, product: Any, attribute: Any, typed: dict[str, Any], stored: dict[str, Any]) -> None:
        stored[_key(attribute.name)] = self.values.create(product=product, attribute=attribute, **typed)
        if attribute.categories.exists() or attribute.values.count() == 1:
            attribute.categories.add(product.category_id)
