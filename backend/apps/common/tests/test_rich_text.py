from apps.common.rich_text import sanitize_rich_text


def test_keeps_allowed_markup():
    html = "<h2>عنوان</h2><p>متن <strong>پررنگ</strong></p><ul><li>یک</li></ul>"
    assert sanitize_rich_text(html) == html


def test_strips_scripts_handlers_and_styles():
    dirty = '<p onclick="x()" style="color:red">hi<script>alert(1)</script></p><img src=x onerror=alert(1)>'
    assert sanitize_rich_text(dirty) == "<p>hi</p>"


def test_blocks_javascript_links_and_adds_rel():
    assert "javascript" not in sanitize_rich_text('<a href="javascript:alert(1)">x</a>')
    assert 'rel="noopener noreferrer nofollow"' in sanitize_rich_text('<a href="https://example.com">x</a>')


def test_plain_text_is_preserved():
    assert sanitize_rich_text("متن ساده") == "متن ساده"
