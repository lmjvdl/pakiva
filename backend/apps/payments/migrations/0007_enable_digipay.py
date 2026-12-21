from django.db import migrations

DIGIPAY_FEE_PERCENT = 9  # the highest commission DigiPay charges across its purchase types


def enable_digipay(apps, schema_editor):
    gateway_model = apps.get_model("payments", "PaymentGateway")
    gateway_model.objects.filter(kind="digipay").update(is_active=True, fee_percent=DIGIPAY_FEE_PERCENT)


class Migration(migrations.Migration):
    dependencies = [("payments", "0006_gateway_icon_fee")]
    operations = [migrations.RunPython(enable_digipay, migrations.RunPython.noop)]
