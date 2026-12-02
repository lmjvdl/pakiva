from django.db import migrations

# (name, english name, slug) in display order; the shop's real brand list.
BRANDS = (
    ("بوش", "Bosch", "bosch"),
    ("فیلیپس", "Philips", "philips"),
    ("پاناسونیک", "Panasonic", "panasonic"),
    ("وی جی آر", "VGR", "vgr"),
    ("شیگلم", "", "shiglam"),
    ("انزو", "Enzo", "enzo"),
    ("کاخلر", "", "kachler"),
    ("ارشیا", "Arshia", "arshia"),
    ("ساتیا", "Satia", "satia"),
    ("پارس خزر", "Pars Khazar", "pars-khazar"),
    ("سپاهان جارو", "", "sepahan-jaroo"),
    ("مباشی", "", "mabashi"),
    ("دلونگی", "DeLonghi", "delonghi"),
    ("نوا", "Nova", "nova"),
)


def replace_brands(apps, schema_editor) -> None:
    """Create the real brands, move demo products off the placeholder brands, then drop the emptied placeholders."""
    Brand = apps.get_model("brands", "Brand")
    Product = apps.get_model("catalog", "Product")
    keep = []
    for order, (name, english, slug) in enumerate(BRANDS, start=1):
        brand = Brand.objects.filter(name=name).first() or Brand(name=name)
        brand.english_name = brand.english_name or english
        brand.slug = slug
        brand.sort_order, brand.is_active = order, True
        brand.save()
        keep.append(brand)
    stale = Brand.objects.exclude(pk__in=[b.pk for b in keep])
    demo = Product.objects.filter(brand__in=stale, sku__startswith="DEMO").order_by("pk")
    for index, product in enumerate(demo):
        product.brand = keep[index % len(keep)]
        product.save(update_fields=["brand"])
    for brand in stale:
        if not Product.objects.filter(brand=brand).exists():
            brand.delete()
        else:
            brand.sort_order = 1000 + brand.sort_order  # real products still use it: keep, listed last
            brand.save(update_fields=["sort_order"])


class Migration(migrations.Migration):
    dependencies = [("brands", "0002_alter_brand_icon"), ("catalog", "0008_seed_colors")]
    operations = [migrations.RunPython(replace_brands, migrations.RunPython.noop)]
