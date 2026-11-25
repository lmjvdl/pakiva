from django.db.models import Q
from django.utils import timezone
from rest_framework import viewsets
from rest_framework.generics import ListAPIView
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny

from apps.banners.codenames import BANNER_MANAGE
from apps.banners.models import Banner
from apps.banners.serializers.banner import BannerAdminSerializer, BannerPublicSerializer
from apps.rbac.permissions import has_permission


class BannerListView(ListAPIView):
    """Live banners for the home hero."""

    serializer_class = BannerPublicSerializer
    permission_classes = [AllowAny]
    pagination_class = None

    def get_queryset(self):
        now = timezone.now()
        return Banner.objects.filter(is_active=True).filter(
            Q(starts_at__isnull=True) | Q(starts_at__lte=now), Q(ends_at__isnull=True) | Q(ends_at__gt=now)
        )


class BannerAdminViewSet(viewsets.ModelViewSet):
    queryset = Banner.objects.all()
    serializer_class = BannerAdminSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    permission_classes = [has_permission(BANNER_MANAGE)]
    pagination_class = None
