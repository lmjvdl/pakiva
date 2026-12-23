import pytest

from apps.catalog.services.warranty import clean_warranty_info, drop_no_warranty


@pytest.mark.parametrize("text", ["بدون گارانتی", " بدون گارانتی. ", "فاقد گارانتی"])
def test_no_warranty_is_shown_as_nothing(text: str) -> None:
    assert clean_warranty_info(text) == ""


def test_real_warranty_is_kept() -> None:
    assert clean_warranty_info(" گارانتی ۲۴ ماهه شرکتی ") == "گارانتی ۲۴ ماهه شرکتی"


def test_sentence_leaves_the_description_and_the_note_title() -> None:
    html = "<p><strong>گارانتی و مرجوعی:</strong> بدون گارانتی. در صورت شکستگی کالا قابل بازگشت است.</p>"
    assert drop_no_warranty(html) == "<p><strong>مرجوعی:</strong> در صورت شکستگی کالا قابل بازگشت است.</p>"


@pytest.mark.parametrize("html", [
    "<p><strong>گارانتی و مرجوعی:</strong> گارانتی ۲۴ ماهه. متن</p>", "<p>خرید کالای بدون گارانتی از دست‌فروش توصیه نمی‌شود.</p>", "",
])
def test_other_texts_are_untouched(html: str) -> None:
    assert drop_no_warranty(html) == html
