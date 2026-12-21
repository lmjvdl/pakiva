from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path

from apps.accounts.urls import admin_urlpatterns as accounts_admin_urls
from apps.articles.urls import admin_urlpatterns as articles_admin_urls
from apps.banners.urls import admin_urlpatterns as banners_admin_urls
from apps.brands.urls import admin_urlpatterns as brands_admin_urls
from apps.buyerphotos.urls import admin_urlpatterns as buyerphotos_admin_urls
from apps.catalog.urls import admin_urlpatterns as catalog_admin_urls
from apps.errorlog.urls import admin_urlpatterns as errorlog_admin_urls
from apps.auditlog.urls import admin_urlpatterns as auditlog_admin_urls
from apps.accounting.urls import admin_urlpatterns as accounting_admin_urls
from apps.documents.urls import admin_urlpatterns as documents_admin_urls
from apps.installments.urls import admin_urlpatterns as installments_admin_urls
from apps.treasury.urls import admin_urlpatterns as treasury_admin_urls
from apps.inventory.urls import admin_urlpatterns as inventory_admin_urls
from apps.contact.urls import admin_urlpatterns as contact_admin_urls
from apps.common.views import OnlineVisitorsView
from apps.common.views_realtime import RealtimeTicketView
from apps.marketplace.urls import admin_urlpatterns as marketplace_admin_urls
from apps.notifications.urls import admin_urlpatterns as notifications_admin_urls
from apps.orders.urls import admin_urlpatterns as orders_admin_urls
from apps.owners.urls import admin_urlpatterns as owners_admin_urls
from apps.payments.urls import admin_urlpatterns as payments_admin_urls
from apps.buyerphotos.urls import admin_urlpatterns as buyerphotos_admin_urls
from apps.comments.urls import admin_urlpatterns as comments_admin_urls
from apps.feedback.urls import admin_urlpatterns as feedback_admin_urls
from apps.marketing.urls import admin_urlpatterns as marketing_admin_urls
from apps.qa.urls import admin_urlpatterns as qa_admin_urls
from apps.returns.urls import admin_urlpatterns as returns_admin_urls
from apps.reviews.urls import admin_urlpatterns as reviews_admin_urls
from apps.shipping.urls import admin_urlpatterns as shipping_admin_urls
from apps.sms.urls import admin_urlpatterns as sms_admin_urls
from apps.surveys.urls import admin_urlpatterns as surveys_admin_urls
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
    path("api/returns/", include("apps.returns.urls")),
    path("api/shipping/", include("apps.shipping.urls")),
    path("api/marketplace/", include("apps.marketplace.urls")),
    path("api/support/", include("apps.tickets.urls")),
    path("api/content/", include("apps.articles.urls")),
    path("api/content/", include("apps.banners.urls")),
    path("api/content/", include("apps.contact.urls")),
    path("api/seo/", include("apps.seo.urls")),
    path("api/reviews/", include("apps.reviews.urls")),
    path("api/buyer-photos/", include("apps.buyerphotos.urls")),
    path("api/qa/", include("apps.qa.urls")),
    path("api/alerts/", include("apps.alerts.urls")),
    path("api/marketing/", include("apps.marketing.urls")),
    path("api/comments/", include("apps.comments.urls")),
    path("api/surveys/", include("apps.surveys.urls")),
    path("api/feedback/", include("apps.feedback.urls")),
    path("api/admin/", include(accounts_admin_urls)),
    path("api/admin/rbac/", include("apps.rbac.urls")),
    path("api/admin/catalog/", include(catalog_admin_urls)),
    path("api/admin/catalog/", include(brands_admin_urls)),
    path("api/admin/catalog/", include(owners_admin_urls)),
    path("api/admin/orders/", include(orders_admin_urls)),
    path("api/admin/payments/", include(payments_admin_urls)),
    path("api/admin/returns/", include(returns_admin_urls)),
    path("api/admin/shipping/", include(shipping_admin_urls)),
    path("api/admin/errors/", include(errorlog_admin_urls)),
    path("api/admin/audit/", include(auditlog_admin_urls)),
    path("api/admin/accounting/", include(accounting_admin_urls)),
    path("api/admin/treasury/", include(treasury_admin_urls)),
    path("api/admin/documents/", include(documents_admin_urls)),
    path("api/admin/installments/", include(installments_admin_urls)),
    path("api/admin/inventory/", include(inventory_admin_urls)),
    path("api/admin/sms/", include(sms_admin_urls)),
    path("api/admin/marketing/", include(marketing_admin_urls)),
    path("api/admin/support/", include(tickets_admin_urls)),
    path("api/admin/content/", include(articles_admin_urls)),
    path("api/admin/content/", include(banners_admin_urls)),
    path("api/admin/content/", include(contact_admin_urls)),
    path("api/admin/community/", include(reviews_admin_urls)),
    path("api/admin/community/", include(buyerphotos_admin_urls)),
    path("api/admin/community/", include(qa_admin_urls)),
    path("api/admin/community/", include(comments_admin_urls)),
    path("api/admin/community/", include(surveys_admin_urls)),
    path("api/admin/community/", include(feedback_admin_urls)),
    path("api/admin/presence/", OnlineVisitorsView.as_view(), name="admin-presence"),
    path("api/admin/notifications/", include(notifications_admin_urls)),
    path("api/admin/realtime/ticket/", RealtimeTicketView.as_view(), name="admin-realtime-ticket"),
    path("api/admin/reports/", include("apps.reports.urls")),
    path("api/admin/marketplace/", include(marketplace_admin_urls)),
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

handler404 = "apps.common.views.json_not_found"
