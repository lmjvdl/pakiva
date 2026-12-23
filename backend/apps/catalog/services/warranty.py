import re

_NONE = r"(?:بدون|فاقد)\s+گارانتی"
_ONLY_NONE = re.compile(rf"^\s*{_NONE}\s*[.!،]?\s*$")
# A sentence that says nothing but "no warranty": it starts after a tag or another sentence and ends with a full stop or a tag.
_NONE_SENTENCE = re.compile(rf"(^|[>.؟!]\s*){_NONE}\s*(?:[.!]\s*|(?=<|$))")
_NOTE_TITLE = "گارانتی و مرجوعی:"


def clean_warranty_info(text: str) -> str:
    """The warranty line shown to customers; a product without a warranty shows nothing at all."""
    return "" if _ONLY_NONE.match(text) else text.strip()


def drop_no_warranty(html: str) -> str:
    """Remove "no warranty" sentences from a description, and the word from the title of the note they stood in."""
    cleaned = _NONE_SENTENCE.sub(lambda match: match.group(1), html)
    return cleaned if cleaned == html else cleaned.replace(_NOTE_TITLE, "مرجوعی:")
