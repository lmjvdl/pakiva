from typing import Any

from rest_framework import serializers

from apps.articles.models import Article
from apps.articles.services import articles as service
from apps.catalog.models import Product
from apps.common import messages
from apps.common.exceptions import DomainError


class ArticleListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Article
        fields = ("slug", "title", "excerpt", "cover", "cover_alt", "tags", "published_at", "reading_minutes")


class ArticleDetailSerializer(ArticleListSerializer):
    """Public article: validated tree only, never the raw source."""

    related_product_slugs = serializers.SlugRelatedField(source="related_products", many=True, read_only=True, slug_field="slug")

    class Meta(ArticleListSerializer.Meta):
        fields = (*ArticleListSerializer.Meta.fields, "content", "meta_title", "meta_description", "related_product_slugs", "updated_at")


class ArticleAdminSerializer(serializers.ModelSerializer):
    """Admin: accepts `source` text or an uploaded `source_file`; compiles it on save."""

    source = serializers.CharField(required=False, allow_blank=True, trim_whitespace=False)
    source_file = serializers.FileField(write_only=True, required=False)
    related_products = serializers.PrimaryKeyRelatedField(many=True, queryset=Product.objects.all(), required=False)

    class Meta:
        model = Article
        fields = (
            "id", "title", "slug", "excerpt", "cover", "cover_alt", "source", "source_file", "content", "tags",
            "status", "published_at", "reading_minutes", "meta_title", "meta_description", "related_products",
            "created_at", "updated_at",
        )
        read_only_fields = ("content", "published_at", "reading_minutes", "status")

    def validate_tags(self, tags: Any) -> list[str]:
        if not isinstance(tags, list) or len(tags) > 10 or not all(isinstance(t, str) and 0 < len(t) <= 40 for t in tags):
            raise serializers.ValidationError("حداکثر ۱۰ برچسب متنی مجاز است.")
        return tags

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        file = attrs.pop("source_file", None)
        if file is not None:
            attrs["source"] = service.read_source_file(file)
        if self.instance is None and not attrs.get("source"):
            raise DomainError(messages.ARTICLE_SOURCE_REQUIRED)
        return attrs

    def create(self, validated_data: dict[str, Any]) -> Article:
        related = validated_data.pop("related_products", [])
        article = Article(author=self.context["request"].user, **{k: v for k, v in validated_data.items() if k != "source"})
        service.apply_source(article, validated_data["source"])
        article.save()
        article.related_products.set(related)
        return article

    def update(self, instance: Article, validated_data: dict[str, Any]) -> Article:
        related = validated_data.pop("related_products", None)
        source = validated_data.pop("source", None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if source:
            service.apply_source(instance, source)
        instance.save()
        if related is not None:
            instance.related_products.set(related)
        return instance


class PreviewSerializer(serializers.Serializer):
    source = serializers.CharField(trim_whitespace=False)
