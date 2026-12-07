from pathlib import Path

from django.core.files.base import ContentFile
from django.db import migrations

LOGO_DIR = Path(__file__).resolve().parent.parent / "default_logos"

GROUPS = [
    ("direct", "تماس مستقیم", "سریع‌ترین راه برای پیگیری سفارش، مشاوره‌ی خرید و دریافت پاسخ."),
    ("iranian", "پیام‌رسان‌های ایرانی", "از پیام‌رسان‌های داخلی که همیشه در دسترس شماست، پیام بدهید."),
    ("global", "پیام‌رسان‌ها و شبکه‌های اجتماعی", "اخبار، تخفیف‌ها و معرفی محصولات جدید را دنبال کنید یا پیام بدهید."),
]
CHAT, VISIT = ("chat", "شروع گفتگو"), ("visit", "مشاهده صفحه")
# key, Persian name, group, value type, link template, (action, label)
TYPES = [
    ("phone", "تلفن ثابت", "direct", "phone", "tel:{digits}", ("call", "تماس بگیرید")),
    ("mobile", "تلفن همراه", "direct", "phone", "tel:{digits}", ("call", "تماس بگیرید")),
    ("fax", "فکس", "direct", "phone", "", ("none", "")),
    ("sms", "پیامک", "direct", "phone", "sms:{digits}", ("sms", "ارسال پیامک")),
    ("email", "ایمیل", "direct", "email", "mailto:{value}", ("mail", "ارسال ایمیل")),
    ("website", "وب‌سایت", "direct", "url", "{value}", ("visit", "مشاهده وب‌سایت")),
    ("eitaa", "ایتا", "iranian", "handle", "https://eitaa.com/{value}", CHAT),
    ("rubika", "روبیکا", "iranian", "handle", "https://rubika.ir/{value}", CHAT),
    ("bale", "بله", "iranian", "handle", "https://ble.ir/{value}", CHAT),
    ("soroush", "سروش پلاس", "iranian", "handle", "https://splus.ir/{value}", CHAT),
    ("igap", "آی‌گپ", "iranian", "handle", "https://igap.net/{value}", CHAT),
    ("gap", "گپ", "iranian", "handle", "https://gap.im/{value}", CHAT),
    ("aparat", "آپارات", "iranian", "handle", "https://www.aparat.com/{value}", VISIT),
    ("telegram", "تلگرام", "global", "handle", "https://t.me/{value}", CHAT),
    ("whatsapp", "واتس‌اپ", "global", "number", "https://wa.me/{number}", CHAT),
    ("instagram", "اینستاگرام", "global", "handle", "https://instagram.com/{value}", VISIT),
    ("linkedin", "لینکدین", "global", "handle", "https://www.linkedin.com/in/{value}", VISIT),
    ("x", "ایکس (توییتر)", "global", "handle", "https://x.com/{value}", VISIT),
    ("facebook", "فیسبوک", "global", "handle", "https://facebook.com/{value}", VISIT),
    ("youtube", "یوتیوب", "global", "handle", "https://youtube.com/@{value}", VISIT),
    ("tiktok", "تیک‌تاک", "global", "handle", "https://www.tiktok.com/@{value}", VISIT),
    ("snapchat", "اسنپ‌چت", "global", "handle", "https://www.snapchat.com/add/{value}", VISIT),
    ("pinterest", "پینترست", "global", "handle", "https://pinterest.com/{value}", VISIT),
    ("threads", "تردز", "global", "handle", "https://www.threads.net/@{value}", VISIT),
    ("reddit", "ردیت", "global", "handle", "https://www.reddit.com/user/{value}", VISIT),
    ("github", "گیت‌هاب", "global", "handle", "https://github.com/{value}", VISIT),
    ("signal", "سیگنال", "global", "number", "https://signal.me/#p/%2B{number}", CHAT),
    ("skype", "اسکایپ", "global", "handle", "skype:{value}?chat", CHAT),
    ("discord", "دیسکورد", "global", "handle", "https://discord.gg/{value}", CHAT),
    ("viber", "وایبر", "global", "number", "viber://chat?number=%2B{number}", CHAT),
    ("line", "لاین", "global", "handle", "https://line.me/ti/p/~{value}", CHAT),
    ("wechat", "وی‌چت", "global", "handle", "", ("none", "")),
]


def seed(apps, schema_editor) -> None:
    ChannelGroup = apps.get_model("contact", "ChannelGroup")
    ChannelType = apps.get_model("contact", "ChannelType")
    ContactChannel = apps.get_model("contact", "ContactChannel")
    groups = {key: ChannelGroup.objects.create(title=title, description=text, sort_order=order) for order, (key, title, text) in enumerate(GROUPS)}
    types = {}
    for order, (key, name, group, value_type, template, (action, label)) in enumerate(TYPES):
        channel_type = ChannelType(
            key=key, name=name, group=groups[group], value_type=value_type, link_template=template,
            action=action, action_label=label, sort_order=order,
        )
        channel_type.logo.save(f"{key}.svg", ContentFile((LOGO_DIR / f"{key}.svg").read_bytes()), save=False)
        channel_type.save()
        types[key] = channel_type
    for channel in ContactChannel.objects.exclude(kind=""):
        channel.type = types.get(channel.kind)
        channel.save(update_fields=["type"])


class Migration(migrations.Migration):
    dependencies = [("contact", "0003_channel_types")]
    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]
