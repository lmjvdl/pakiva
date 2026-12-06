from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path

from apps.accounts.urls import admin_urlpatterns as accounts_admin_urls
from apps.articles.urls import admin_urlpatterns as articles_admin_urls
from apps.banners.urls import admin_urlpatterns as banners_admin_urls
from apps.brands.urls import admin_urlpatterns as brands_admin_urls
from apps.catalog.urls import admin_urlpatterns as catalog_admin_urls
from apps.contact.urls import admin_urlpatterns as contact_admin_urls
from apps.common.views import OnlineVisitorsView
from apps.marketplace.urls import admin_urlpatterns as marketplace_admin_urls
from apps.orders.urls import admin_urlpatterns as orders_admin_urls
from apps.owners.urls import admin_urlpatterns as owners_admin_urls
from apps.payments.urls import admin_urlpatterns as payments_admin_urls
from apps.shipping.urls import admin_urlpatterns as shipping_admin_urls
from apps.sms.urls import admin_urlpatterns as sms_admin_urls
from apps.tickets.urls import admin_urlpatterns as tickets_admin_urls

urlpatterns = [
    path("api/", include("apps.common.urls")),
    path("api/geo/", include("apps.geo.urls")),
    path("api/accounts/", include("apps.accounts.urls")),
    path("api/catalog/", include("apps.catalog.urls")),
    path("api/catalog/", include("apps.brands.urls")),
    path("api/cart/", include("apps.cart.urls")),
    path("api/shop/", include("apps.orders.urls")),
    path("api/payments/", include("apps.payments.urls")),
    path("api/shipping/", include("apps.shipping.urls")),
    path("api/marketplace/", include("apps.marketplace.urls")),
    path("api/support/", include("apps.tickets.urls")),
    path("api/content/", include("apps.articles.urls")),
    path("api/content/", include("apps.banners.urls")),
    path("api/content/", include("apps.contact.urls")),
    path("api/admin/", include(accounts_admin_urls)),
    path("api/admin/rbac/", include("apps.rbac.urls")),
    path("api/admin/catalog/", include(catalog_admin_urls)),
    path("api/admin/catalog/", include(brands_admin_urls)),
    path("api/admin/catalog/", include(owners_admin_urls)),
    path("api/admin/orders/", include(orders_admin_urls)),
    path("api/admin/payments/", include(payments_admin_urls)),
    path("api/admin/shipping/", include(shipping_admin_urls)),
    path("api/admin/sms/", include(sms_admin_urls)),
    path("api/admin/support/", include(tickets_admin_urls)),
    path("api/admin/content/", include(articles_admin_urls)),
    path("api/admin/content/", include(banners_admin_urls)),
    path("api/admin/content/", include(contact_admin_urls)),
    path("api/admin/presence/", OnlineVisitorsView.as_view(), name="admin-presence"),
    path("api/admin/reports/", include("apps.reports.urls")),
    path("api/admin/marketplace/", include(marketplace_admin_urls)),
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

handler404 = "apps.common.views.json_not_found"
