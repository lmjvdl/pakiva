import pytest

from apps.catalog.models import AttributeDefinition, AttributeOption, Product, ProductAttributeValue
from apps.catalog.services.glance_specs import GlanceMover, read_glance_table
from apps.catalog.tests.factories import ProductFactory

BEFORE, AFTER = "<h2>بررسی</h2><p>متن</p>", "<h2>مناسب برای</h2><p>خانه</p>"


def table(*rows: tuple[str, str]) -> str:
    return "<h2>مشخصات در یک نگاه</h2><table><tbody>" + "".join(f"<tr><th><p>{a}</p></th><td><p>{b}</p></td></tr>" for a, b in rows) + "</tbody></table>"


def product_with(*rows: tuple[str, str]) -> Product:
    return ProductFactory(description=BEFORE + table(*rows) + AFTER)


def give(product: Product, name: str, *, unit: str = "", **value) -> None:
    kind = {"value_text": "text", "value_number": "number", "value_bool": "boolean"}[next(iter(value))]
    attribute, _ = AttributeDefinition.objects.get_or_create(name=name, kind=kind, unit=unit, defaults={"slug": f"s{AttributeDefinition.objects.count()}"})
    ProductAttributeValue.objects.create(product=product, attribute=attribute, **value)


def move(product: Product) -> dict[str, object]:
    assert GlanceMover(AttributeDefinition.objects, AttributeOption.objects, ProductAttributeValue.objects).move(product)
    product.refresh_from_db()
    rows = product.attribute_values.select_related("attribute")
    return {row.attribute.name: row.value_text or row.value_number or row.value_bool for row in rows}


@pytest.mark.django_db
def test_section_leaves_the_description_and_missing_specs_are_created() -> None:
    product = product_with(("برند", "BMB"), ("رنگ", "طوسی"), ("پوشش", "تفلون نچسب"), ("", ""))
    assert move(product) == {"رنگ": "طوسی", "پوشش": "تفلون نچسب"}
    assert product.description == BEFORE + AFTER
    color = AttributeDefinition.objects.get(name="رنگ")
    assert color.slug == "color" and color.is_filterable and list(color.categories.all()) == [product.category]


@pytest.mark.django_db
def test_facts_the_product_already_has_are_not_repeated() -> None:
    product = product_with(("سایز تلویزیون", "۳۷ تا ۵۲ اینچ"), ("توان", "۵۰۰ تا ۲۰۰۰ وات"), ("فن", "دارد"), ("وزن", "۵٫۶ کیلوگرم"))
    give(product, "حداقل سایز تلویزیون", unit="اینچ", value_number=37)
    give(product, "حداکثر سایز تلویزیون", unit="اینچ", value_number=52)
    give(product, "توان مصرفی", unit="وات", value_number=2000)
    give(product, "حداقل توان گرمایشی", unit="وات", value_number=500)
    give(product, "وزن", unit="کیلوگرم", value_number="5.6")
    assert set(move(product)) == {"حداقل سایز تلویزیون", "حداکثر سایز تلویزیون", "توان مصرفی", "حداقل توان گرمایشی", "وزن", "فن"}


@pytest.mark.django_db
def test_existing_attributes_are_reused_only_in_their_own_unit() -> None:
    other = ProductFactory()
    give(other, "توان مصرفی", unit="وات", value_number=100)
    give(other, "حجم باددهی", unit="متر مکعب در دقیقه", value_number=9)
    product = product_with(("توان", "۱۸۰۰ وات"), ("حجم باددهی", "۳۴۰۰ متر مکعب بر ساعت"))
    assert move(product) == {"توان مصرفی": 1800, "حجم باددهی": "۳۴۰۰ متر مکعب بر ساعت"}


@pytest.mark.django_db
def test_different_information_is_kept_under_its_own_name() -> None:
    product = product_with(("اتصال‌ها", "بلوتوث، USB"))
    give(product, "ورودی‌ها", value_text="USB")
    assert move(product) == {"ورودی‌ها": "USB", "اتصال‌ها": "بلوتوث، USB"}


def test_tables_we_do_not_fully_understand_are_left_alone() -> None:
    assert read_glance_table("<p>متن</p>") is None
    assert read_glance_table("<h2>مشخصات در یک نگاه</h2><table><tbody><tr><td>a</td><td>b</td></tr></tbody></table>") is None
