from django.db import migrations

OLD_BODY = "سفارش {order_number} ارسال شد. کد رهگیری: {tracking_code}"
NEW_BODY = "سفارش {order_number} شما تحویل پست داده شد. کد رهگیری: {tracking_code}\nپیگیری مرسوله: {link}"


def add_tracking_link(apps, schema_editor) -> None:
    apps.get_model("sms", "SmsTemplate").objects.filter(key="order_shipped", body=OLD_BODY).update(body=NEW_BODY)


class Migration(migrations.Migration):

    dependencies = [("sms", "0006_amounts_in_toman")]

    operations = [migrations.RunPython(add_tracking_link, migrations.RunPython.noop)]
