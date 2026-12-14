from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.responses import success_response
from apps.seo.selectors.sitemap import sitemap_entries
from apps.seo.selectors.url_changes import url_changes


class UrlChangesView(APIView):
    """Old public URLs for the storefront proxy: 301 targets and 410 paths."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        return success_response(url_changes())


class SitemapEntriesView(APIView):
    """Slugs and last-modified dates of every public page, for the storefront sitemap."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        return success_response(sitemap_entries())
