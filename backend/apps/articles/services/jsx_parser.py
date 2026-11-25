"""Strict parser for a restricted JSX subset.

The article source is NEVER executed. It is parsed into a plain JSON tree made only of
whitelisted tags/attributes and literal values, which the storefront renders with its own
components. Anything outside the subset (imports, expressions, handlers, styles, scripts)
is rejected with a Persian, line-numbered message.
"""
import html
import re
from dataclasses import dataclass
from typing import Any

Node = dict[str, Any]

TEXT_TAGS = {"p", "strong", "em", "b", "i", "u", "small", "span", "code", "blockquote", "li", "figcaption", "th", "td", "a"}
BLOCK_TAGS = {"h2", "h3", "h4", "ul", "ol", "pre", "table", "thead", "tbody", "tr", "div", "section", "figure"}
VOID_TAGS = {"br", "hr", "img", "ProductCard"}
CUSTOM_TAGS = {"Callout", "ProductCard", "FaqItem"}
ALLOWED_TAGS = TEXT_TAGS | BLOCK_TAGS | VOID_TAGS | CUSTOM_TAGS

COMMON_ATTRS = {"id"}
TAG_ATTRS: dict[str, set[str]] = {
    "a": {"href", "title", "rel"},
    "img": {"src", "alt", "width", "height", "title"},
    "td": {"colSpan", "rowSpan"},
    "th": {"colSpan", "rowSpan"},
    "Callout": {"type"},
    "ProductCard": {"slug"},
    "FaqItem": {"question"},
}

_NAME = re.compile(r"[A-Za-z][A-Za-z0-9]*")
_ATTR = re.compile(r"[A-Za-z][A-Za-z0-9-]*")
_SLUG = re.compile(r"^[\w؀-ۿ-]{1,220}$")
_ID = re.compile(r"^[A-Za-z0-9_؀-ۿ-]{1,80}$")
_INT = re.compile(r"^\d{1,4}$")
_CONTROL = re.compile(r"[\x00-\x1f\x7f]")


class JsxError(Exception):
    """Parse or policy violation; `message` is Persian and includes the line."""

    def __init__(self, message: str, line: int) -> None:
        super().__init__(message)
        self.message = f"خطا در خط {line}: {message}"
        self.line = line


@dataclass
class Limits:
    max_nodes: int
    max_depth: int


_IMPORT = re.compile(r"^\s*import\s+(?:[\w*{}\s,]+\s+from\s+)?[\"']", re.M)

_WRAPPERS = [
    re.compile(r"^\s*export\s+default\s+function\s*\w*\s*\(\s*\)\s*\{\s*return\s*(?P<body>.*?);?\s*\}\s*;?\s*$", re.S),
    re.compile(r"^\s*export\s+default\s*\(\s*\)\s*=>\s*(?P<body>.*?);?\s*$", re.S),
]


def _unwrap(source: str) -> tuple[str, int]:
    """Return the JSX body and the line offset removed from the top."""
    for pattern in _WRAPPERS:
        match = pattern.match(source)
        if match:
            body = match.group("body").strip()
            if body.startswith("(") and body.endswith(")"):
                body = body[1:-1]
            return body, source[: match.start("body")].count("\n")
    return source, 0


class _Parser:
    def __init__(self, text: str, line_offset: int, limits: Limits) -> None:
        self.text, self.i, self.offset, self.limits = text, 0, line_offset, limits
        self.nodes = 0

    def line(self, index: int | None = None) -> int:
        return self.text.count("\n", 0, self.i if index is None else index) + 1 + self.offset

    def fail(self, message: str, index: int | None = None) -> JsxError:
        return JsxError(message, self.line(index))

    def skip_ws(self) -> None:
        while self.i < len(self.text) and self.text[self.i].isspace():
            self.i += 1

    def count(self) -> None:
        self.nodes += 1
        if self.nodes > self.limits.max_nodes:
            raise self.fail("تعداد عناصر مقاله بیش از حد مجاز است.")

    # ---- top level
    def parse_document(self) -> list[Node]:
        self.skip_ws()
        if not self.text.startswith("<", self.i):
            raise self.fail("مقاله باید با یک تگ JSX شروع شود (مثلاً export default function Article() { return ( ... ) }).")
        children = self.parse_element(0)
        self.skip_ws()
        if self.i < len(self.text):
            raise self.fail("محتوای اضافه بعد از پایان مقاله وجود دارد (مقاله باید یک عنصر ریشه یا <>...</> داشته باشد).")
        return children

    # ---- children
    def parse_children(self, closing: str | None, depth: int) -> list[Node]:
        if depth > self.limits.max_depth:
            raise self.fail("عمق تو در تویی عناصر بیش از حد مجاز است.")
        children: list[Node] = []
        while self.i < len(self.text):
            char = self.text[self.i]
            if self.text.startswith("</", self.i):
                if closing is None:
                    raise self.fail("تگ بسته‌کننده بدون تگ باز.")
                return children
            if char == "<":
                children.extend(self.parse_element(depth))
            elif char == "{":
                node = self.parse_expression_child()
                if node:
                    children.append(node)
            else:
                node = self.parse_text()
                if node:
                    children.append(node)
        if closing is not None:
            raise self.fail(f"تگ <{closing}> بسته نشده است.")
        return children

    def parse_text(self) -> Node | None:
        start = self.i
        while self.i < len(self.text) and self.text[self.i] not in "<{":
            self.i += 1
        raw = self.text[start : self.i]
        value = self._collapse(raw)
        if not value:
            return None
        self.count()
        return {"type": "text", "value": html.unescape(value)}

    @staticmethod
    def _collapse(raw: str) -> str:
        """JSX whitespace rules: trim lines containing newlines, join with a single space."""
        if "\n" not in raw:
            return raw
        lines = raw.split("\n")
        parts = []
        for index, line in enumerate(lines):
            if index > 0:
                line = line.lstrip()
            if index < len(lines) - 1:
                line = line.rstrip()
            if line:
                parts.append(line)
        return " ".join(parts)

    # ---- expressions
    def parse_expression_child(self) -> Node | None:
        start = self.i
        self.i += 1  # {
        self.skip_ws()
        if self.text.startswith("/*", self.i):
            end = self.text.find("*/", self.i)
            if end == -1:
                raise self.fail("توضیح (comment) بسته نشده است.", start)
            self.i = end + 2
            self.skip_ws()
            self._expect("}")
            return None
        value = self.parse_literal()
        self.skip_ws()
        self._expect("}")
        if isinstance(value, bool):
            return None
        self.count()
        return {"type": "text", "value": str(value)}

    def parse_literal(self) -> str | int | float | bool:
        """A string, number, boolean or template literal without interpolation."""
        char = self.text[self.i] if self.i < len(self.text) else ""
        if char in "\"'":
            end = self.text.find(char, self.i + 1)
            if end == -1:
                raise self.fail("رشته بسته نشده است.")
            value = self.text[self.i + 1 : end]
            self.i = end + 1
            return value
        if char == "`":
            end = self.text.find("`", self.i + 1)
            if end == -1:
                raise self.fail("رشته بسته نشده است.")
            value = self.text[self.i + 1 : end]
            if "${" in value:
                raise self.fail("استفاده از عبارت‌های ${...} مجاز نیست.")
            self.i = end + 1
            return value
        for word, result in (("true", True), ("false", False)):
            if self.text.startswith(word, self.i) and not self.text[self.i + len(word) : self.i + len(word) + 1].isalnum():
                self.i += len(word)
                return result
        match = re.compile(r"-?\d+(\.\d+)?").match(self.text, self.i)
        if match:
            self.i = match.end()
            return float(match.group()) if "." in match.group() else int(match.group())
        raise self.fail("فقط مقدارهای ساده (متن، عدد، true/false) مجاز است؛ کد جاوااسکریپت مجاز نیست.")

    def _expect(self, token: str) -> None:
        if not self.text.startswith(token, self.i):
            raise self.fail(f"به‌جای این، «{token}» انتظار می‌رفت.")
        self.i += len(token)

    # ---- elements
    def parse_element(self, depth: int) -> list[Node]:
        start = self.i
        self.i += 1  # <
        if self.text.startswith(">", self.i):  # fragment
            self.i += 1
            children = self.parse_children("", depth + 1)
            self._expect("</")
            self._expect(">")
            return children
        match = _NAME.match(self.text, self.i)
        if not match:
            raise self.fail("نام تگ نامعتبر است.", start)
        tag = match.group()
        self.i = match.end()
        if tag not in ALLOWED_TAGS:
            hint = " (عنوان اصلی از روی «عنوان مقاله» ساخته می‌شود؛ از h2 تا h4 استفاده کنید)" if tag == "h1" else ""
            raise self.fail(f"تگ <{tag}> مجاز نیست{hint}.", start)
        props = self.parse_attributes(tag)
        self.skip_ws()
        self.count()
        node: Node = {"type": "element", "tag": tag, "props": props, "children": []}
        if self.text.startswith("/>", self.i):
            self.i += 2
            return [node]
        if tag in VOID_TAGS:
            raise self.fail(f"تگ <{tag}> باید خودبسته باشد (<{tag} />).", start)
        self._expect(">")
        node["children"] = self.parse_children(tag, depth + 1)
        self._expect("</")
        close = _NAME.match(self.text, self.i)
        if not close or close.group() != tag:
            raise self.fail(f"تگ بسته‌کننده با <{tag}> هماهنگ نیست.")
        self.i = close.end()
        self.skip_ws()
        self._expect(">")
        self._validate_required(tag, props, start)
        return [node]

    def _validate_required(self, tag: str, props: dict[str, Any], start: int) -> None:
        required = {"FaqItem": "question"}.get(tag)
        if required and not props.get(required):
            raise self.fail(f"ویژگی «{required}» برای <{tag}> الزامی است.", start)

    def parse_attributes(self, tag: str) -> dict[str, Any]:
        props: dict[str, Any] = {}
        allowed = COMMON_ATTRS | TAG_ATTRS.get(tag, set())
        while True:
            self.skip_ws()
            if self.i >= len(self.text):
                raise self.fail(f"تگ <{tag}> کامل نشده است.")
            if self.text[self.i] in ">/":
                break
            match = _ATTR.match(self.text, self.i)
            if not match:
                raise self.fail("ویژگی (attribute) نامعتبر است.")
            name = match.group()
            self.i = match.end()
            if name not in allowed:
                raise self.fail(f"ویژگی «{name}» روی <{tag}> مجاز نیست.")
            value: Any = True
            if self.text.startswith("=", self.i):
                self.i += 1
                if self.text.startswith("{", self.i):
                    self.i += 1
                    self.skip_ws()
                    value = self.parse_literal()
                    self.skip_ws()
                    self._expect("}")
                else:
                    value = html.unescape(self.parse_literal())
            props[name] = self._validate_attr(tag, name, value)
        self._require_attrs(tag, props)
        return props

    def _require_attrs(self, tag: str, props: dict[str, Any]) -> None:
        needed = {"img": ("src", "alt"), "a": ("href",), "ProductCard": ("slug",)}.get(tag, ())
        for name in needed:
            if not props.get(name):
                raise self.fail(f"ویژگی «{name}» برای <{tag}> الزامی است.")

    def _validate_attr(self, tag: str, name: str, value: Any) -> Any:
        if not isinstance(value, (str, int, float)) or isinstance(value, bool):
            raise self.fail(f"مقدار ویژگی «{name}» نامعتبر است.")
        text = str(value)
        if _CONTROL.search(text) or len(text) > 500:
            raise self.fail(f"مقدار ویژگی «{name}» نامعتبر است.")
        if name in {"href", "src"}:
            self._check_url(name, text)
        elif name in {"width", "height", "colSpan", "rowSpan"}:
            if not _INT.match(text):
                raise self.fail(f"ویژگی «{name}» باید عدد صحیح باشد.")
            return int(text)
        elif name == "id" and not _ID.match(text):
            raise self.fail("مقدار id نامعتبر است.")
        elif name == "slug" and not _SLUG.match(text):
            raise self.fail("slug محصول نامعتبر است.")
        elif name == "type" and text not in {"info", "warning", "success"}:
            raise self.fail("type در Callout باید info، warning یا success باشد.")
        elif name == "rel" and not set(text.split()) <= {"nofollow", "sponsored", "ugc", "noopener", "noreferrer"}:
            raise self.fail("مقدار rel مجاز نیست.")
        return text

    def _check_url(self, name: str, url: str) -> None:
        lowered = url.strip().lower()
        relative = url.startswith("/") and not url.startswith("//")
        allowed_schemes = ("https://", "http://") if name == "src" else ("https://", "http://", "mailto:", "tel:")
        if not (relative or lowered.startswith(allowed_schemes) or (name == "href" and url.startswith("#"))):
            raise self.fail(f"آدرس «{name}» مجاز نیست (فقط http/https یا مسیر داخلی).")


def parse_article_source(source: str, *, max_nodes: int, max_depth: int) -> list[Node]:
    """Parse restricted JSX into a normalized JSON tree, or raise JsxError."""
    if not source.strip():
        raise JsxError("فایل مقاله خالی است.", 1)
    imported = _IMPORT.search(source)
    if imported:
        raise JsxError("استفاده از import مجاز نیست.", source.count("\n", 0, imported.start()) + 1)
    body, offset = _unwrap(source)
    return _Parser(body, offset, Limits(max_nodes, max_depth)).parse_document()


def extract_text(nodes: list[Node]) -> str:
    """Plain text of a tree with collapsed whitespace (for reading time and excerpts)."""

    def collect(items: list[Node]) -> list[str]:
        parts: list[str] = []
        for node in items:
            parts.extend([node["value"]] if node["type"] == "text" else collect(node["children"]))
        return parts

    return " ".join(" ".join(collect(nodes)).split())
