import random
from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.accounts.models import User
from apps.brands.models import Brand
from apps.owners.models import Owner
from apps.orders.models import Order, OrderItem, OrderStatus
from apps.catalog.models import AttributeDefinition, AttributeKind, AttributeOption, Category, Product, ProductAttributeValue
from apps.catalog.services.category import refresh_category_path
from apps.inventory.models import MovementKind
from apps.inventory.services.stock import set_stock

TREE = {
    "یخچال و فریزر": {"یخچال": ["یخچال ساید بای ساید", "یخچال فریزر بالا"], "فریزر": []},
    "لباسشویی و ظرفشویی": {"ماشین لباسشویی": [], "ماشین ظرفشویی": []},
    "لوازم آشپزخانه": {"اجاق گاز": [], "مایکروویو": [], "هود": []},
    "تلویزیون": {"تلویزیون": []},
    "جاروبرقی و نظافت": {"جاروبرقی": [], "بخارشوی": []},
}
BRANDS = ["بوش", "فیلیپس", "پاناسونیک", "وی جی آر", "شیگلم", "انزو", "کاخلر", "ارشیا", "ساتیا", "پارس خزر", "سپاهان جارو", "مباشی", "دلونگی", "نوا"]
OWNERS = ["فروشگاه", "هماهنگ تجارت", "بازرگانی پارس"]


def make_category(name: str, parent: Category | None) -> Category:
    slug = f"cat-{Category.objects.count() + 1}"
    category, _ = Category.objects.get_or_create(name=name, parent=parent, defaults={"slug": slug})
    return refresh_category_path(category)


class Command(BaseCommand):
    """Populate demo categories, brands and products for local development."""

    help = "Create demo catalog data (development only)."

    def handle(self, *args, **options) -> None:
        random.seed(7)
        brands = [Brand.objects.get_or_create(name=n, defaults={"slug": f"b{i}"})[0] for i, n in enumerate(BRANDS)]
        leaves: list[Category] = []
        for root_name, children in TREE.items():
            root = make_category(root_name, None)
            leaves.append(root) if not children else None
            for child_name, grandchildren in children.items():
                child = make_category(child_name, root)
                leaves.append(child) if not grandchildren else None
                leaves.extend(make_category(g, child) for g in grandchildren)
        volume, _ = AttributeDefinition.objects.get_or_create(slug="volume", defaults={"name": "ظرفیت", "kind": AttributeKind.NUMBER, "unit": "لیتر"})
        color, _ = AttributeDefinition.objects.get_or_create(slug="color", defaults={"name": "رنگ", "kind": AttributeKind.CHOICE})
        options = [AttributeOption.objects.get_or_create(attribute=color, value=v)[0] for v in ["سفید", "نقره‌ای", "مشکی", "طوسی"]]
        owners = [Owner.objects.get_or_create(name=n)[0] for n in OWNERS]
        now = timezone.now()
        for i in range(1, 61):
            leaf = random.choice(leaves)
            discount = random.choice([0, 0, 10, 15, 20, 30])
            price = random.randrange(50, 900) * 10_000
            product, created = Product.objects.get_or_create(
                sku=f"DEMO{i:03d}",
                defaults={
                    "title": f"{leaf.name} مدل {i}", "slug": f"demo-{i}", "brand": random.choice(brands), "owner": random.choice(owners), "category": leaf,
                    "price": price, "cost_price": int(price * 0.65), "discount_percent": discount,
                    "discount_ends_at": now + timedelta(days=7) if discount else None,
                    "insurance_cost": random.choice([0, 500, 1000]), "weight_grams": random.randrange(5, 60) * 1000,
                    "length_cm": random.randrange(30, 80), "width_cm": random.randrange(30, 70), "height_cm": random.randrange(30, 90),
                    "sold_count": random.randrange(0, 300), "short_description": f"{leaf.name} با کیفیت عالی",
                    "description": "توضیحات نمونه برای محصول آزمایشی.",
                },
            )
            if created:
                set_stock(product_id=product.pk, quantity=random.choice([0, 5, 40, 200]), kind=MovementKind.INITIAL)
                ProductAttributeValue.objects.create(product=product, attribute=volume, value_number=random.choice([7, 10, 14, 18, 24]))
                ProductAttributeValue.objects.create(product=product, attribute=color, option=random.choice(options))
        self.seed_orders(now)
        self.stdout.write(self.style.SUCCESS("demo data ready"))

    def seed_orders(self, now) -> None:
        """Create ~90 days of paid demo orders so the reports have data."""
        if Order.objects.filter(number__startswith="DM").exists():
            return
        products = list(Product.objects.filter(sku__startswith="DEMO").select_related("brand", "owner"))
        users = [User.objects.get_or_create(username=f"0912000{i:04d}", defaults={"mobile": f"0912000{i:04d}"})[0] for i in range(12)]
        provinces = ["تهران", "اصفهان", "فارس", "خراسان رضوی", "آذربایجان شرقی"]
        for n in range(1, 121):
            paid_at = now - timedelta(days=random.randrange(0, 90), hours=random.randrange(0, 24))
            lines = random.sample(products, random.randrange(1, 4))
            items_total = 0
            order = Order.objects.create(
                number=f"DM{n:07d}", user=random.choice(users), status=random.choice([OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED, OrderStatus.DELIVERED, OrderStatus.CANCELLED]),
                receiver_name="مشتری نمونه", receiver_mobile="09120000000", province=random.choice(provinces), city="شهر",
                postal_code="1234567890", address_line="نشانی نمونه", items_total=0, total=0, paid_at=paid_at,
            )
            for product in lines:
                qty = random.randrange(1, 6)
                unit = product.price - product.price * product.discount_percent // 100
                items_total += unit * qty
                OrderItem.objects.create(
                    order=order, product=product, title=product.title, sku=product.sku, brand_name=product.brand.name, owner_name=product.owner.name, quantity=qty,
                    original_price=product.price, discount_percent=product.discount_percent, unit_price=unit, cost_price=product.cost_price,
                )
            order.items_total, order.shipping_cost = items_total, 30_000
            order.total = items_total + 30_000
            order.save()
            Order.objects.filter(pk=order.pk).update(created_at=paid_at)
