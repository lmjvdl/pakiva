def is_valid_national_id(value: str) -> bool:
    """Iranian national code: 10 digits, not all equal, with the standard weighted check digit."""
    if len(value) != 10 or not value.isdigit() or len(set(value)) == 1:
        return False
    total = sum(int(digit) * (10 - index) for index, digit in enumerate(value[:9]))
    remainder = total % 11
    check = int(value[9])
    return check == remainder if remainder < 2 else check == 11 - remainder
