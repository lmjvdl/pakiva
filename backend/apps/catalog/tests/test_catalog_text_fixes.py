from decimal import Decimal

import pytest

from apps.articles.models import Article
from apps.catalog.models import AttributeDefinition, Product, ProductAttributeValue
from apps.catalog.services.dsp_name import rename_dsp, with_dsp
from apps.catalog.services.tv_protector_specs import add_protector_specs, rename_protector_specs
from apps.catalog.tests.factories import AttributeFactory, BrandFactory, ProductFactory


@pytest.mark.parametrize(("text", "expected"), [
    ("اتو مو دی‌اس‌پی مدل 10022", "اتو مو DSP مدل 10022"),
    ("دی اس پی", "DSP"),
    ("دی‌اس‌پی (DSP) و DSP (دی اس پی)", "DSP و DSP"),
    ("زیادی اس پیچ", "زیادی اس پیچ"),
])
def test_persian_spellings_become_english(text: str, expected: str) -> None:
    assert with_dsp(text) == expected


@pytest.mark.django_db
def test_every_text_column_is_renamed_and_the_rest_is_left_alone() -> None:
    product = ProductFactory(title="آسیاب دی‌اس‌پی", slug="آسیاب-دی-اس-پی", description="<p>آسیاب دی اس پی</p>")
    ProductFactory()
    article = Article.objects.create(title="راهنما", slug="a", tags=["دی اس پی"])
    assert rename_dsp(Product) == 1 and rename_dsp(Article) == 1
    product.refresh_from_db()
    article.refresh_from_db()
    assert (product.title, product.description, article.tags) == ("آسیاب DSP", "<p>آسیاب DSP</p>", ["DSP"])
    assert product.slug == "آسیاب-دی-اس-پی"


@pytest.mark.django_db
def test_the_persian_name_still_finds_the_brand(client) -> None:
    ProductFactory(title="آسیاب DSP", brand=BrandFactory(name="DSP"))
    ProductFactory(title="آسیاب دیگر")
    response = client.get("/api/catalog/products/", {"search": "آسیاب دی اس پی"})
    assert [row["title"] for row in response.json()["data"]["results"]] == ["آسیاب DSP"]


@pytest.mark.django_db
def test_protectors_get_material_and_thickness_of_their_sheet() -> None:
    kumiko = ProductFactory(title="محافظ صفحه تلویزیون ورق Kumiko سایز ۵۵ اینچ")
    marise = ProductFactory(title="محافظ صفحه تلویزیون ورق Marise سایز ۵۵ اینچ")
    ProductFactory(title="براکت تلویزیون Kumiko")
    for _ in range(2):
        assert add_protector_specs(AttributeDefinition.objects, Product.objects, ProductAttributeValue.objects) == 2
    specs = lambda product: {row.attribute.name: row.value_text or row.value_number for row in product.attribute_values.select_related("attribute")}  # noqa: E731
    assert specs(kumiko) == {"متریال": "ژاپن", "ضخامت": Decimal("2")}
    assert specs(marise) == {"متریال": "توکیو", "ضخامت": Decimal("1.8")}
    assert ProductAttributeValue.objects.count() == 4


@pytest.mark.django_db
def test_rows_under_older_attributes_with_the_same_slug_are_moved() -> None:
    AttributeDefinition.objects.all().delete()
    older = [AttributeFactory(name="جنس ورق", slug="sheet-material"), AttributeFactory(name="ضخامت ورق", slug="sheet-thickness")]
    protector, other = ProductFactory(title="محافظ صفحه تلویزیون ورق Kumiko"), ProductFactory(title="سینی")
    for product in (protector, other):
        ProductAttributeValue.objects.create(product=product, attribute=older[0], value_text="ژاپن")
    assert rename_protector_specs(AttributeDefinition.objects, Product.objects, ProductAttributeValue.objects) == 1
    assert set(protector.attribute_values.values_list("attribute__name", flat=True)) == {"متریال", "ضخامت"}
    assert list(other.attribute_values.values_list("attribute__name", flat=True)) == ["جنس ورق"]
