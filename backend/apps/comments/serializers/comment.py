from rest_framework import serializers

from apps.comments.models import ArticleComment
from apps.common.models import ModerationStatus
from apps.common.text import PublicTextField
from apps.utils.helper_functions import public_display_name

STORE_NAME = "تیم هوم‌پلاس"


class CommentWriteSerializer(serializers.Serializer):
    body = PublicTextField(min_length=3, max_length=1500)
    parent = serializers.IntegerField(required=False, allow_null=True, default=None)


class ReplySerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = ArticleComment
        fields = ("id", "author_name", "body", "is_staff", "created_at")

    def get_author_name(self, obj: ArticleComment) -> str:
        return STORE_NAME if obj.is_staff else public_display_name(obj.user)


class CommentSerializer(ReplySerializer):
    replies = serializers.SerializerMethodField()

    class Meta(ReplySerializer.Meta):
        fields = (*ReplySerializer.Meta.fields, "replies")

    def get_replies(self, obj: ArticleComment) -> list[dict]:
        approved = [r for r in obj.replies.all() if r.status == ModerationStatus.APPROVED]
        return ReplySerializer(approved, many=True).data


class OwnCommentSerializer(ReplySerializer):
    status_label = serializers.CharField(source="get_status_display")

    class Meta(ReplySerializer.Meta):
        fields = (*ReplySerializer.Meta.fields, "status", "status_label", "rejection_reason", "parent")


class AdminCommentSerializer(OwnCommentSerializer):
    article = serializers.SerializerMethodField()
    user = serializers.SerializerMethodField()

    class Meta(OwnCommentSerializer.Meta):
        fields = (*OwnCommentSerializer.Meta.fields, "article", "user", "moderated_at")

    def get_article(self, obj: ArticleComment) -> dict:
        return {"id": obj.article_id, "title": obj.article.title, "slug": obj.article.slug}

    def get_user(self, obj: ArticleComment) -> dict:
        return {"id": obj.user_id, "mobile": obj.user.mobile, "name": obj.user.get_full_name()}
