"""End-to-end smoke test against a RUNNING stack.

Usage:
    python scripts/smoke_test.py --front http://localhost:3100 --api http://localhost:8000/api \
        --admin-user javad --admin-password 1234

Requires: httpx. The stack must have PAYMENTS_ALLOW_FAKE=true (fake gateway) and seed_defaults/seed_demo applied.
It creates real records (a customer, an order, a ticket, a marketplace, an article); use a dev/staging instance.
"""
import argparse
import re
import secrets
import sys
import time

import httpx

results: list[tuple[bool, str]] = []


def check(name: str, condition: bool, detail: str = "") -> None:
    results.append((condition, name))
    print(f"{'PASS' if condition else 'FAIL'}  {name}" + (f"  [{detail}]" if detail and not condition else ""))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--front", default="http://localhost:3100")
    parser.add_argument("--api", default="http://localhost:8000/api")
    parser.add_argument("--admin-user", default="javad")
    parser.add_argument("--admin-password", default="1234")
    args = parser.parse_args()
    front, api = args.front.rstrip("/"), args.api.rstrip("/")
    anon = httpx.Client(timeout=30)
    customer = httpx.Client(timeout=30)
    admin = httpx.Client(timeout=30)

    # ---- public pages
    categories = anon.get(f"{api}/catalog/categories/").json()["data"]
    slug = categories[0]["slug"]
    for path in ["/", "/categories", "/amazing", f"/category/{slug}", "/product/demo-1", "/articles", "/login", "/cart", "/sitemap.xml", "/robots.txt"]:
        response = anon.get(front + path)
        check(f"GET {path} -> 200", response.status_code == 200, str(response.status_code))
    check("unknown page -> 404", anon.get(front + "/no-such-page").status_code == 404)
    home = anon.get(front + "/")
    csp = home.headers.get("content-security-policy", "")
    nonce = re.search(r"'nonce-([^']+)'", csp)
    scripts = [s for s in re.findall(r"<script\b([^>]*)>", home.text) if "ld+json" not in s]
    check("CSP nonce on every executable script", bool(nonce) and all(f'nonce="{nonce.group(1)}"' in s for s in scripts))
    check("home has the amazing slider and brand name", "شگفت" in home.text and "هوم‌پلاس" in home.text)
    product = anon.get(f"{api}/catalog/products/demo-1/").text
    check("cost price never public", "cost_price" not in product and "unit_profit" not in product)
    check("filters + search work", anon.get(f"{api}/catalog/products/", params={"search": "ليوان", "ordering": "final_price", "has_discount": "true"}).status_code == 200)

    # ---- admin auth
    check("/admin redirects anonymous users", anon.get(f"{front}/admin").status_code in (302, 307))
    check("admin BFF rejects anonymous users", anon.get(f"{front}/bff-admin/reports/overview/").status_code == 401)
    bad = admin.post(f"{front}/admin-session/login", json={"username": args.admin_user, "password": "definitely-wrong"})
    check("admin login: wrong password rejected with backend message", bad.status_code == 401 and bool(bad.json()["message"]))
    good = admin.post(f"{front}/admin-session/login", json={"username": args.admin_user, "password": args.admin_password})
    check("admin login ok, tokens only in cookies", good.status_code == 200 and "access" not in good.text and "admin_access" in admin.cookies)
    for path in ["/admin", "/admin/products", "/admin/categories", "/admin/orders", "/admin/tickets", "/admin/reports/sales", "/admin/marketplaces", "/admin/settings/payment"]:
        check(f"admin page {path}", admin.get(front + path).status_code == 200)

    # ---- customer: OTP login (code read from the admin SMS log), cart, checkout, payment
    mobile = "0912" + str(secrets.randbelow(10**7)).zfill(7)
    check("OTP request", anon.post(f"{api}/accounts/otp/request/", json={"mobile": mobile}).status_code == 200)
    time.sleep(0.5)
    logs = admin.get(f"{front}/bff-admin/sms/logs/", params={"search": mobile}).json()["data"]["results"]
    code = re.search(r"(\d{5})", logs[0]["text"]).group(1)
    verify = customer.post(f"{front}/session/verify", json={"mobile": mobile, "code": code})
    check("customer login via OTP", verify.status_code == 200 and "access" not in verify.text)
    buyable = anon.get(f"{api}/catalog/products/amazing/").json()["data"][0]["id"]
    add = customer.post(f"{front}/bff/cart/items/", json={"product_id": buyable, "quantity": 2})
    check("add to cart (backend message shown to user)", add.status_code == 200 and bool(add.json()["message"]), add.text[:150])
    address = customer.post(f"{front}/bff/accounts/addresses/", json={
        "title": "خانه", "receiver_name": "مشتری تست", "receiver_mobile": "09121234567", "province": "تهران",
        "city": "تهران", "postal_code": "1234567890", "address_line": "خیابان ولیعصر، پلاک ۱"})
    address_id = address.json()["data"]["id"]
    quote = customer.post(f"{front}/bff/shop/checkout/quote/", json={"address_id": address_id}).json()["data"]
    check("shipping quote added to total", quote["shipping_cost"] > 0 and quote["total"] > quote["items_total"])
    checkout = customer.post(f"{front}/bff/shop/checkout/", json={"address_id": address_id})
    check("checkout creates order and payment url", checkout.status_code == 201, checkout.text[:200])
    payment = checkout.json()["data"]
    callback = httpx.get(payment["payment_url"], follow_redirects=False, timeout=30)
    check("gateway callback redirects to result page", callback.status_code == 302 and payment["order_number"] in callback.headers["location"])
    result = customer.get(f"{front}/payment/result", params={"order": payment["order_number"]})
    check("payment result page shows success", result.status_code == 200 and "پرداخت شما با موفقیت" in result.text)
    check("order listed for the customer", payment["order_number"] in customer.get(f"{front}/orders").text)

    # ---- tickets
    ticket = customer.post(f"{front}/bff/support/tickets/", data={"department": "1", "priority": "normal", "subject": "تست دودی", "body": "این یک تیکت آزمایشی است"})
    check("ticket created", ticket.status_code == 201)
    ticket_id = admin.get(f"{front}/bff-admin/support/tickets/", params={"search": "تست دودی"}).json()["data"]["results"][0]["id"]
    check("staff reply", admin.post(f"{front}/bff-admin/support/tickets/{ticket_id}/reply/", data={"body": "پاسخ پشتیبان"}).status_code == 200)
    number = ticket.json()["data"]["number"]
    check("customer sees the reply", "پاسخ پشتیبان" in customer.get(f"{front}/tickets/{number}").text)

    # ---- admin catalog + reports
    created = admin.post(f"{front}/bff-admin/catalog/categories/", json={"name": f"دسته تست {mobile[-4:]}", "slug": f"smoke-{mobile[-6:]}", "is_active": True})
    check("admin creates category", created.status_code == 201)
    reports = admin.get(f"{front}/bff-admin/reports/overview/", params={"granularity": "month"})
    summary = reports.json()["data"]["summary"]
    check("overview report has revenue and profit", reports.status_code == 200 and summary["revenue"] > 0 and "profit" in summary)
    csv = admin.get(f"{front}/bff-admin/reports/products/", params={"export": "csv"})
    check("CSV export", csv.status_code == 200 and csv.headers["content-type"].startswith("text/csv"))
    check("Jalali range accepted", admin.get(f"{front}/bff-admin/reports/sales/", params={"start_j": "1405-01-01", "end_j": "1405-09-03", "granularity": "month"}).status_code == 200)

    # ---- marketplace feed
    marketplace = admin.post(f"{front}/bff-admin/marketplace/marketplaces/", json={
        "name": "ترب تست", "slug": f"torob-{mobile[-4:]}", "kind": "torob", "price_unit": "toman", "default_format": "json",
        "is_active": True, "price_markup_percent": 0, "min_stock": 0, "include_out_of_stock": False, "categories": []}).json()["data"]
    feed_url = f"{api}/marketplace/feed/{marketplace['slug']}/"
    check("feed rejects missing token", anon.get(feed_url).status_code == 401)
    feed = anon.get(feed_url, headers={"X-Feed-Token": marketplace["token"]})
    check("feed returns products without cost price", feed.status_code == 200 and feed.json()["count"] > 0 and "cost_price" not in feed.text)
    check("XML feed", anon.get(feed_url, params={"format": "xml", "token": marketplace["token"]}).headers["content-type"].startswith("application/xml"))

    # ---- article (restricted JSX) -> SSR page with JSON-LD
    jsx = '<><p>مقدمه</p><h2>سرفصل</h2><ProductCard slug="demo-1" /><FaqItem question="سؤال تست؟"><p>پاسخ</p></FaqItem></>'
    article_slug = f"smoke-{mobile[-6:]}"
    article = admin.post(f"{front}/bff-admin/content/articles/", json={"title": "مقاله دودی", "slug": article_slug, "source": jsx})
    check("article created from JSX", article.status_code == 201)
    unsafe = admin.post(f"{front}/bff-admin/content/articles/", json={"title": "x", "slug": "unsafe-" + article_slug, "source": "<p onClick={x}>a</p>"})
    check("unsafe JSX rejected", unsafe.status_code == 400)
    admin.post(f"{front}/bff-admin/content/articles/{article.json()['data']['id']}/publish/")
    page = anon.get(f"{front}/articles/{article_slug}")
    check("article page SSR with FAQ JSON-LD", page.status_code == 200 and "FAQPage" in page.text and "export default" not in page.text)

    failed = [name for ok, name in results if not ok]
    print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
