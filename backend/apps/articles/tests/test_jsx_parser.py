import pytest

from apps.articles.services.jsx_parser import JsxError, extract_text, parse_article_source


def parse(source: str):
    return parse_article_source(source, max_nodes=500, max_depth=10)


def test_function_wrapper_fragment_and_whitespace() -> None:
    tree = parse("""
    export default function Article() {
      return (
        <>
          <h2 id="intro">معرفی</h2>
          <p>
            لیوان <strong>کاغذی</strong>
            مناسب مهمانی است.
          </p>
        </>
      );
    }
    """)
    assert [n["tag"] for n in tree] == ["h2", "p"]
    assert tree[0]["props"] == {"id": "intro"}
    assert extract_text(tree[1:]) == "لیوان کاغذی مناسب مهمانی است."


def test_bare_jsx_and_arrow_wrapper() -> None:
    assert parse("<p>سلام</p>")[0]["tag"] == "p"
    assert parse("export default () => (<p>سلام</p>)")[0]["tag"] == "p"


def test_literal_expressions_and_entities() -> None:
    tree = parse('<p>{"متن"} {`قالب`} {42} {/* یادداشت */} &amp; &lt;</p>')
    assert " ".join(extract_text(tree).split()) == "متن قالب 42 & <"


def test_components_and_attrs() -> None:
    tree = parse("""<div>
      <Callout type="info"><p>نکته</p></Callout>
      <ProductCard slug="demo-1" />
      <FaqItem question="چند روز؟"><p>سه روز</p></FaqItem>
      <img src="https://cdn.example.com/a.jpg" alt="لیوان" width="300" />
      <a href="/category/cups" rel="nofollow">لینک</a>
    </div>""")
    tags = [n["tag"] for n in tree[0]["children"]]
    assert tags == ["Callout", "ProductCard", "FaqItem", "img", "a"]
    assert tree[0]["children"][3]["props"]["width"] == 300


@pytest.mark.parametrize(
    "source",
    [
        "<script>alert(1)</script>",
        "<p onClick={x}>a</p>",
        '<p onclick="x()">a</p>',
        '<p style="color:red">a</p>',
        '<a href="javascript:alert(1)">x</a>',
        '<a href="//evil.example">x</a>',
        '<img src="data:image/png;base64,AAA" alt="x" />',
        "<img src='/a.png' />",
        "<p>{someVariable}</p>",
        "<p>{foo()}</p>",
        "<p>{`a ${b}`}</p>",
        "<h1>عنوان</h1>",
        "<iframe src='https://x.y'></iframe>",
        'import x from "y";\nexport default function A() { return <p>a</p>; }',
        "const a = 1;",
        "<p>باز نشده",
        "<p>a</div>",
        "<br>",
        '<Callout type="evil">x</Callout>',
        "<FaqItem><p>x</p></FaqItem>",
        '<ProductCard slug="a b" />',
        "<p>a</p> اضافه",
        "",
    ],
)
def test_rejects_unsafe_or_invalid(source: str) -> None:
    with pytest.raises(JsxError):
        parse(source)


def test_error_message_has_persian_line_number() -> None:
    with pytest.raises(JsxError) as info:
        parse("<div>\n<p>ok</p>\n<script></script>\n</div>")
    assert "خط ۳" in info.value.message or "خط 3" in info.value.message


def test_limits() -> None:
    with pytest.raises(JsxError):
        parse_article_source("<div>" + "<p>a</p>" * 50 + "</div>", max_nodes=20, max_depth=10)
    with pytest.raises(JsxError):
        parse_article_source("<div>" * 12 + "x" + "</div>" * 12, max_nodes=500, max_depth=5)
