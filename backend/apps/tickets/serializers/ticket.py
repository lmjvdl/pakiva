from rest_framework import serializers

from apps.accounts.models import User
from apps.common import messages
from apps.orders.models import Order
from apps.tickets.models import Department, Priority, Ticket, TicketAttachment, TicketMessage


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ("id", "name", "slug", "description", "response_sla_hours", "is_active", "sort_order")


class DepartmentPublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ("id", "name", "description")


class AttachmentSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = TicketAttachment
        fields = ("id", "original_name", "size", "url")

    def get_url(self, obj: TicketAttachment) -> str:
        """Authenticated download route (the file itself is never publicly served)."""
        prefix = "admin/support" if self.context.get("staff") else "support"
        return f"/api/{prefix}/attachments/{obj.pk}/"


class MessageSerializer(serializers.ModelSerializer):
    attachments = AttachmentSerializer(many=True, read_only=True)

    class Meta:
        model = TicketMessage
        fields = ("id", "body", "is_staff", "is_internal", "created_at", "attachments")


class TicketListSerializer(serializers.ModelSerializer):
    department = serializers.CharField(source="department.name", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    priority_label = serializers.CharField(source="get_priority_display", read_only=True)

    class Meta:
        model = Ticket
        fields = (
            "number", "subject", "department", "priority", "priority_label", "status", "status_label",
            "last_activity_at", "created_at", "rating",
        )


class TicketDetailSerializer(TicketListSerializer):
    """Customer view: internal notes are never included."""

    messages = serializers.SerializerMethodField()

    class Meta(TicketListSerializer.Meta):
        fields = (*TicketListSerializer.Meta.fields, "closed_at", "messages")

    def get_messages(self, obj: Ticket) -> list[dict]:
        queryset = obj.messages.filter(is_internal=False).prefetch_related("attachments")
        return MessageSerializer(queryset, many=True, context=self.context).data


class AdminTicketListSerializer(TicketListSerializer):
    customer_mobile = serializers.CharField(source="user.mobile", read_only=True)
    assigned_to_name = serializers.CharField(source="assigned_to.username", read_only=True, default=None)
    is_overdue = serializers.BooleanField(read_only=True)
    department_id = serializers.IntegerField(read_only=True)

    class Meta(TicketListSerializer.Meta):
        fields = (*TicketListSerializer.Meta.fields, "id", "department_id", "customer_mobile", "assigned_to", "assigned_to_name", "sla_due_at", "first_response_at", "is_overdue")


class AdminTicketDetailSerializer(AdminTicketListSerializer):
    messages = serializers.SerializerMethodField()
    order_number = serializers.CharField(source="order.number", read_only=True, default=None)

    class Meta(AdminTicketListSerializer.Meta):
        fields = (*AdminTicketListSerializer.Meta.fields, "closed_at", "order_number", "messages")

    def get_messages(self, obj: Ticket) -> list[dict]:
        return MessageSerializer(obj.messages.prefetch_related("attachments"), many=True, context={**self.context, "staff": True}).data


class TicketCreateSerializer(serializers.Serializer):
    department = serializers.PrimaryKeyRelatedField(queryset=Department.objects.filter(is_active=True))
    subject = serializers.CharField(max_length=200)
    priority = serializers.ChoiceField(choices=Priority.choices, default=Priority.NORMAL)
    body = serializers.CharField(max_length=5000)
    order_number = serializers.CharField(max_length=20, required=False, allow_blank=True)

    def validate(self, attrs: dict) -> dict:
        number = attrs.pop("order_number", "")
        attrs["order"] = None
        if number:
            order = Order.objects.filter(number=number, user=self.context["user"]).first()
            if order is None:
                raise serializers.ValidationError({"order_number": messages.TICKET_BAD_ORDER})
            attrs["order"] = order
        return attrs


class ReplySerializer(serializers.Serializer):
    body = serializers.CharField(max_length=5000)
    internal = serializers.BooleanField(required=False, default=False)


class RatingSerializer(serializers.Serializer):
    rating = serializers.IntegerField(min_value=1, max_value=5)


class AdminTicketUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[("closed", "closed"), ("open", "open")], required=False)
    priority = serializers.ChoiceField(choices=Priority.choices, required=False)
    assigned_to = serializers.PrimaryKeyRelatedField(queryset=User.objects.filter(is_active=True), required=False, allow_null=True)
    department = serializers.PrimaryKeyRelatedField(queryset=Department.objects.all(), required=False)
