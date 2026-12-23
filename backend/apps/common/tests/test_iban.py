import pytest

from apps.common.iban import is_valid_iban, normalize_iban

VALID = "IR062960000000100324200001"


@pytest.mark.parametrize("value", [VALID, "ir06 2960 0000 0010 0324 2000 01", "IR06-2960-0000-0010-0324-2000-01", "062960000000100324200001", "IR۰۶۲۹۶۰۰۰۰۰۰۰۱۰۰۳۲۴۲۰۰۰۰۱"])
def test_accepts_valid_iban_in_any_spelling(value: str) -> None:
    assert is_valid_iban(value)


@pytest.mark.parametrize("value", ["", "IR06296000000010032420000", "IR062960000000100324200002", "DE89370400440532013000", "IR06296000000010032420000X"])
def test_rejects_bad_iban(value: str) -> None:
    assert not is_valid_iban(value)


def test_normalize_strips_separators_and_uppercases() -> None:
    assert normalize_iban(" ir06 2960-0000 ") == "IR0629600000"
