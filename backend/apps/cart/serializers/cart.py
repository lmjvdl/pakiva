from rest_framework import serializers

from apps.cart.selectors.cart import CartLine


class CartItemInputSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    variant_id = serializers.IntegerField(min_value=1, required=False, allow_null=True, default=None)
    quantity = serializers.IntegerField(min_value=0, max_value=100, default=1)


class CartQuantitySerializer(serializers.Serializer):
    variant_id = serializers.IntegerField(min_value=1, required=False, allow_null=True, default=None)
    quantity = serializers.IntegerField(min_value=0, max_value=100)


class CartPairsSerializer(serializers.Serializer):
    items = CartItemInputSerializer(many=True, max_length=100)

    def to_pairs(self) -> list[CartLine]:
        return [(i["product_id"], i["variant_id"], i["quantity"]) for i in self.validated_data["items"]]
