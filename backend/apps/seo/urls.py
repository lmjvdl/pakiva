from django.urls import path

from apps.seo.views.public import SitemapEntriesView, UrlChangesView

urlpatterns = [
    path("url-changes/", UrlChangesView.as_view(), name="seo-url-changes"),
    path("sitemap/", SitemapEntriesView.as_view(), name="seo-sitemap"),
]
