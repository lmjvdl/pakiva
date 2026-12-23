from django.db import migrations

CREDIT_KINDS = ("digipay", "salampay")


def set_terms(apps, schema_editor) -> None:
    """Start the credit gateways with the common four-part plan (a quarter now, three monthly parts); editable in the admin panel."""
    gateways = apps.get_model("payments", "PaymentGateway").objects
    gateways.filter(kind__in=CREDIT_KINDS, installment_months=0).update(installment_months=3, installment_down_percent=25)


class Migration(migrations.Migration):

    dependencies = [("payments", "0011_gateway_installments")]

    operations = [migrations.RunPython(set_terms, migrations.RunPython.noop)]
