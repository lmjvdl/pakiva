from django.db import migrations

# Name -> display hex of the main colors shoppers expect for home appliances and digital gear.
PALETTE = (
    ("سفید", "#FFFFFF"), ("مشکی", "#1A1A1A"), ("خاکستری", "#8E8E93"), ("نقره‌ای", "#C0C0C0"),
    ("تیتانیومی", "#8A8D8F"), ("گرافیتی", "#41464B"), ("طلایی", "#D4AF37"), ("رزگلد", "#B76E79"),
    ("برنزی", "#A97142"), ("قرمز", "#D32F2F"), ("نارنجی", "#F57C00"), ("زرد", "#FBC02D"),
    ("سبز", "#388E3C"), ("سبز زیتونی", "#6B7A3A"), ("فیروزه‌ای", "#26A69A"), ("آبی", "#1976D2"),
    ("آبی آسمانی", "#4FC3F7"), ("سرمه‌ای", "#1A237E"), ("بنفش", "#7B1FA2"), ("صورتی", "#EC407A"),
    ("قهوه‌ای", "#6D4C41"), ("کرم", "#F5E6C8"), ("بژ", "#D9C3A0"), ("شفاف", "#E3F2FD"),
)


def seed(apps, schema_editor) -> None:
    Color = apps.get_model("catalog", "Color")
    for order, (name, hex_code) in enumerate(PALETTE, start=1):
        Color.objects.get_or_create(name=name, defaults={"hex_code": hex_code, "sort_order": order})


class Migration(migrations.Migration):
    dependencies = [("catalog", "0007_color_and_product_variant")]
    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]
