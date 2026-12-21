from rest_framework import serializers

from apps.documents.models import StoreProfile


class StoreProfileSerializer(serializers.ModelSerializer):
    logo = serializers.ImageField(required=False, allow_null=True)

    class Meta:
        model = StoreProfile
        fields = (
            "name", "legal_name", "logo", "phone", "address", "postal_code", "economic_code", "national_id", "registration_number", "website",
            "contract_terms", "footer_note",
        )
