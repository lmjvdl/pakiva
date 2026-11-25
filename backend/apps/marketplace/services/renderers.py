import csv
import io
from typing import Any
from xml.etree import ElementTree as ET

from django.http import HttpResponse

CSV_COLUMNS = [
    "page_unique", "product_id", "title", "page_url", "current_price", "old_price", "currency", "availability", "stock",
    "brand", "category_name", "category_path", "image_link", "short_desc", "weight_grams", "date_updated",
]
G = "http://base.google.com/ns/1.0"


def render_json(items: list[dict[str, Any]], *, total: int, page: int, max_pages: int) -> dict[str, Any]:
    return {"count": total, "page": page, "max_pages": max_pages, "products": items}


def render_xml(items: list[dict[str, Any]], *, title: str, link: str) -> HttpResponse:
    """RSS 2.0 with Google Merchant (g:) fields."""
    ET.register_namespace("g", G)
    rss = ET.Element("rss", {"version": "2.0"})
    channel = ET.SubElement(rss, "channel")
    ET.SubElement(channel, "title").text = title
    ET.SubElement(channel, "link").text = link
    ET.SubElement(channel, "description").text = title
    for item in items:
        node = ET.SubElement(channel, "item")
        ET.SubElement(node, "title").text = item["title"]
        ET.SubElement(node, "link").text = item["page_url"]
        ET.SubElement(node, "description").text = item["short_desc"] or item["title"]
        fields = {
            "id": item["page_unique"], "price": f'{item["old_price"] or item["current_price"]} {item["currency"]}',
            "availability": "in stock" if item["availability"] == "instock" else "out of stock", "condition": "new",
            "brand": item["brand"], "image_link": item["image_link"], "product_type": item["category_path"], "mpn": item["product_id"],
        }
        if item["old_price"]:
            fields["sale_price"] = f'{item["current_price"]} {item["currency"]}'
        for name, value in fields.items():
            if value:
                ET.SubElement(node, f"{{{G}}}{name}").text = str(value)
    body = b'<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(rss, encoding="utf-8")
    return HttpResponse(body, content_type="application/xml; charset=utf-8")


def _safe(value: Any) -> Any:
    return "'" + value if isinstance(value, str) and value[:1] in ("=", "+", "-", "@") else value


def render_csv(items: list[dict[str, Any]]) -> HttpResponse:
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(CSV_COLUMNS)
    for item in items:
        writer.writerow([_safe("" if item.get(column) is None else item[column]) for column in CSV_COLUMNS])
    return HttpResponse("﻿" + buffer.getvalue(), content_type="text/csv; charset=utf-8")
